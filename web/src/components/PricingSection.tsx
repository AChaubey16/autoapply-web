import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { api } from '@/lib/api';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import type { PlanType } from '@shared/types/api';

export function PricingSection() {
  const navigate = useNavigate();
  const { data: status, invalidate } = useSubscriptionStatus();
  const [notice, setNotice] = useState<string | null>(null);

  const checkoutMutation = useMutation({
    mutationFn: (plan: Exclude<PlanType, 'FREE'>) => api.createCheckout(plan),
    onSuccess: async (res) => {
      await invalidate();
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      setNotice(
        res.planType === 'LIFETIME'
          ? 'Founder Lifetime plan activated.'
          : 'Pro Yearly plan activated.'
      );
    },
  });

  const currentPlan = status?.planType ?? 'FREE';

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role="status"
          className="p-3 rounded-[6px] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-xs text-[var(--color-success)] flex items-center justify-between"
        >
          <span>{notice}</span>
          <span className="coral-stamp">ACTIVE</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Free Starter */}
        <article className="stock-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">Free Starter</h3>
              {currentPlan === 'FREE' && (
                <span className="fig text-xs text-[var(--color-muted)]">Current</span>
              )}
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="fig text-3xl font-semibold text-[var(--color-ink)]">₹0</span>
              <span className="text-sm text-[var(--color-muted)]">/ forever</span>
            </div>
            <p className="mt-2 text-sm text-[var(--color-ink-2)]">
              Verify resume tailoring quality on a real application before paying.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm text-[var(--color-ink-2)]">
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-ink)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>1 full tailored resume + auto-apply submission per month</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-ink)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>Unlimited browsing of direct company career boards</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-ink)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>Free ATS keyword match score preview</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => navigate('/auth?mode=signup')}
            className="btn-card w-full mt-8"
          >
            Try 1 Free Application
          </button>
        </article>

        {/* Pro Yearly */}
        <article className="stock-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">Pro Yearly</h3>
              <span className="fig text-xs text-[var(--color-muted)]">₹167/month</span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="fig text-3xl font-semibold text-[var(--color-ink)]">₹2,000</span>
              <span className="text-sm text-[var(--color-muted)]">/ year</span>
            </div>
            <p className="mt-2 text-sm text-[var(--color-ink-2)]">
              Full daily pipeline for active job searches across all supported ATS portals.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm text-[var(--color-ink-2)]">
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-ink)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>Unlimited tailored resumes &amp; submissions (25/day anti-spam cap)</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-ink)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>Chrome Extension auto-fill for Greenhouse, Lever, Ashby &amp; Workday</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-ink)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>Custom screening question answers &amp; one-time EEO vault</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-ink)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>Priority matching alerts for newly scraped roles</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={checkoutMutation.isPending || currentPlan === 'YEARLY' || currentPlan === 'LIFETIME'}
            onClick={() => checkoutMutation.mutate('YEARLY')}
            className="btn-card w-full mt-8"
          >
            {currentPlan === 'YEARLY'
              ? 'Active Plan'
              : checkoutMutation.isPending
                ? 'Starting checkout...'
                : 'Upgrade to Pro Yearly'}
          </button>
        </article>

        {/* Founder Lifetime */}
        <article className="stock-card p-6 flex flex-col justify-between border-2 border-[var(--color-ink)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">Founder Lifetime</h3>
              <span className="coral-stamp">Best Value</span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="fig text-3xl font-semibold text-[var(--color-ink)]">₹5,000</span>
              <span className="text-sm text-[var(--color-muted)]">one-time</span>
            </div>
            <p className="mt-2 text-sm text-[var(--color-ink-2)]">
              Pay once, use forever. Zero recurring renewals across future job searches.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm text-[var(--color-ink-2)]">
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-paid)] shrink-0 mt-0.5" strokeWidth={2} />
                <span>Everything in Pro Yearly for life</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-paid)] shrink-0 mt-0.5" strokeWidth={2} />
                <span>Zero annual subscription renewals</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[var(--color-paid)] shrink-0 mt-0.5" strokeWidth={2} />
                <span>Early access to new ATS portal integrations</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={checkoutMutation.isPending || currentPlan === 'LIFETIME'}
            onClick={() => checkoutMutation.mutate('LIFETIME')}
            className="btn-ink w-full mt-8"
          >
            {currentPlan === 'LIFETIME'
              ? 'Lifetime Active'
              : checkoutMutation.isPending
                ? 'Starting checkout...'
                : 'Get Founder Lifetime'}
          </button>
        </article>
      </div>
    </div>
  );
}
