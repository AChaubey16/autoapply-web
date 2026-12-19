import { Link, useSearchParams } from 'react-router-dom';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import { PricingSection } from '@/components/PricingSection';

function formatRenewalDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function BillingSettingsPage() {
  const { data: status, isLoading, isError, refetch } = useSubscriptionStatus();
  // Razorpay sends the user back here; the plan turns on when its webhook arrives.
  const [params] = useSearchParams();
  const justPaid = params.get('paid') === '1' && status?.planType === 'FREE';

  return (
    <div className="container-page py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="app-title">
            Billing &amp; monthly quota
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            Manage your AutoApply plan, monthly application allowance, and renewals.
          </p>
        </div>
        <Link to="/dashboard" className="btn-line min-h-9 px-3 text-xs">
          Back to dashboard
        </Link>
      </div>

      {justPaid && (
        <div role="status" className="plans-notice flex items-center justify-between gap-4">
          <span>Payment received. Your plan turns on as soon as Razorpay confirms it, usually within a minute.</span>
          <button type="button" className="btn-line" onClick={() => void refetch()}>Check again</button>
        </div>
      )}

      {isError && (
        <div role="alert" className="flow-error flex items-center justify-between gap-4">
          <span>We could not load your plan. What you see below may be out of date.</span>
          <button type="button" className="btn-line" onClick={() => void refetch()}>Try again</button>
        </div>
      )}

      <div className="stock-card p-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <div className="text-xs text-[var(--color-muted)]">Current plan</div>
          <div className="mt-1 text-lg font-semibold text-[var(--color-ink)]">
            {isLoading
              ? 'Loading...'
              : status?.planType === 'LIFETIME'
                ? 'Founder Lifetime'
                : status?.planType === 'YEARLY'
                  ? 'Pro Yearly'
                  : 'Free Starter'}
          </div>
        </div>

        <div>
          <div className="text-xs text-[var(--color-muted)]">Monthly quota</div>
          <div className="fig mt-1 text-lg font-medium text-[var(--color-ink)]">
            {status?.planType === 'FREE'
              ? `${status.remainingApplications ?? 0} / ${status.monthlyLimit ?? 1} remaining`
              : 'Unlimited (25/day cap)'}
          </div>
        </div>

        <div>
          <div className="text-xs text-[var(--color-muted)]">Renewal / Status</div>
          <div className="fig mt-1 text-lg font-medium text-[var(--color-ink)]">
            {status?.planType === 'LIFETIME'
              ? 'Lifetime Member'
              : status?.planType === 'YEARLY'
                ? `Renews ${formatRenewalDate(status.renewsAt)}`
                : 'Active, ₹0/mo'}
          </div>
        </div>
      </div>

      <PricingSection />
    </div>
  );
}
