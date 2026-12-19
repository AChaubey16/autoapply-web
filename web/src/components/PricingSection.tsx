import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api, getStoredToken } from '@/lib/api';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import type { PlanType } from '@shared/types/api';

export function PricingSection() {
  const navigate = useNavigate();
  const { data: status, invalidate } = useSubscriptionStatus();
  const [notice, setNotice] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const checkoutMutation = useMutation({
    mutationFn: (plan: Exclude<PlanType, 'FREE'>) => api.createCheckout(plan),
    onSuccess: async (res) => {
      await invalidate();
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      setCheckoutError(null);
      setNotice(
        res.planType === 'LIFETIME'
          ? 'Founder Lifetime plan activated.'
          : 'Pro Yearly plan activated.'
      );
    },
    onError: (err) => {
      setNotice(null);
      void err;
      setCheckoutError('Checkout did not start, and you have not been charged. Try again in a minute.');
    },
  });

  const currentPlan = status?.planType ?? 'FREE';

  /** A plan belongs to an account: visitors sign up first, then come back here. */
  const buy = (plan: Exclude<PlanType, 'FREE'>) => {
    if (!getStoredToken()) {
      navigate('/auth?mode=signup&next=%2Fpricing');
      return;
    }
    checkoutMutation.mutate(plan);
  };

  return (
    <div className="plans-wrap">
      {notice && (
        <div role="status" className="plans-notice">
          <span>{notice}</span>
          <span className="coral-stamp">Active</span>
        </div>
      )}

      {checkoutError && <p role="alert" className="flow-error">{checkoutError}</p>}

      <div className="plans">
        {/* Free Starter */}
        <article className="plan">
          <div>
            <div className="plan-head">
              <h3>Free Starter</h3>
              {currentPlan === 'FREE' && (
                <span className="plan-note">Current</span>
              )}
            </div>
            <div className="plan-price">
              <span className="plan-figure">₹0</span>
              <span className="plan-per">/ forever</span>
            </div>
            <p className="plan-line">
              Verify resume tailoring quality on a real application before paying.
            </p>

            <ul className="plan-list">
              <li>1 full tailored resume + auto-apply submission per month</li>
              <li>Unlimited browsing of direct company career boards</li>
              <li>Free ATS keyword match score preview</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => navigate('/auth?mode=signup')}
            className="btn-line plan-action"
          >
            Try 1 Free Application
          </button>
        </article>

        {/* Pro Yearly */}
        <article className="plan">
          <div>
            <div className="plan-head">
              <h3>Pro Yearly</h3>
              <span className="plan-note">₹167/month</span>
            </div>
            <div className="plan-price">
              <span className="plan-figure">₹2,000</span>
              <span className="plan-per">/ year</span>
            </div>
            <p className="plan-line">
              Full daily pipeline for active job searches across all supported ATS portals.
            </p>

            <ul className="plan-list">
              <li>Unlimited tailored resumes &amp; submissions (25/day anti-spam cap)</li>
              <li>Chrome Extension auto-fill for Greenhouse, Lever, Ashby &amp; Workday</li>
              <li>Custom screening question answers &amp; one-time EEO vault</li>
              <li>Priority matching alerts for newly scraped roles</li>
            </ul>
          </div>

          <button
            type="button"
            disabled={checkoutMutation.isPending || currentPlan === 'YEARLY' || currentPlan === 'LIFETIME'}
            onClick={() => buy('YEARLY')}
            className="btn-line plan-action"
          >
            {currentPlan === 'YEARLY'
              ? 'Active Plan'
              : checkoutMutation.isPending
                ? 'Starting checkout…'
                : 'Upgrade to Pro Yearly'}
          </button>
        </article>

        {/* Founder Lifetime */}
        <article className="plan plan-lead">
          <div>
            <div className="plan-head">
              <h3>Founder Lifetime</h3>
              <span className="coral-stamp">Best Value</span>
            </div>
            <div className="plan-price">
              <span className="plan-figure">₹5,000</span>
              <span className="plan-per">one-time</span>
            </div>
            <p className="plan-line">
              Pay once, use forever. Zero recurring renewals across future job searches.
            </p>

            <ul className="plan-list">
              <li>Everything in Pro Yearly for life</li>
              <li>Zero annual subscription renewals</li>
              <li>Early access to new ATS portal integrations</li>
            </ul>
          </div>

          <button
            type="button"
            disabled={checkoutMutation.isPending || currentPlan === 'LIFETIME'}
            onClick={() => buy('LIFETIME')}
            className="btn-ink plan-action"
          >
            {currentPlan === 'LIFETIME'
              ? 'Lifetime Active'
              : checkoutMutation.isPending
                ? 'Starting checkout…'
                : 'Get Founder Lifetime'}
          </button>
        </article>
      </div>
    </div>
  );
}
