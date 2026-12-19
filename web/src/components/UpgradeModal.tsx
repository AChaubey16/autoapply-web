import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { X, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import type { PlanType } from '@shared/types/api';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
}

export function UpgradeModal({ open, onClose }: UpgradeModalProps) {
  const { invalidate } = useSubscriptionStatus();
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const checkoutMutation = useMutation({
    mutationFn: (plan: Exclude<PlanType, 'FREE'>) => api.createCheckout(plan),
    onSuccess: async (res) => {
      await invalidate();
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      onClose();
    },
    onMutate: () => setCheckoutError(null),
    onError: () => setCheckoutError('Checkout did not start, and you have not been charged. Try again in a minute.'),
  });

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
      className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-[var(--color-ink)]/45 p-4"
    >
      <div className="stock-card w-full max-w-2xl p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close upgrade dialog"
          className="absolute right-4 top-4 p-1.5 rounded-[6px] text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <span className="coral-stamp">Monthly Free Limit Reached</span>
        <h2
          id="upgrade-modal-title"
          className="mt-3 text-2xl font-semibold text-[var(--color-ink)]"
        >
          You used your 1 free tailored application this month
        </h2>
        <p className="mt-1.5 text-sm text-[var(--color-ink-2)]">
          Upgrade to keep generating JD-tailored single-page PDFs and auto-filling Greenhouse, Lever, Ashby, and Workday forms.
        </p>

        {checkoutError && <p role="alert" className="flow-error mt-4">{checkoutError}</p>}

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-[8px] border border-[var(--color-rule-2)] bg-[var(--color-paper)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--color-ink)]">Pro Yearly</span>
                <span className="fig text-xs text-[var(--color-muted)]">₹167/mo</span>
              </div>
              <div className="fig text-2xl font-semibold text-[var(--color-ink)] mt-2">
                ₹2,000 <span className="text-xs font-normal text-[var(--color-muted)]">/ year</span>
              </div>
              <ul className="mt-4 space-y-1.5 text-xs text-[var(--color-ink-2)]">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Unlimited tailored PDFs (25/day cap)</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Full Chrome Extension auto-fill</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Screening Q&amp;A + EEO vault</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              disabled={checkoutMutation.isPending}
              onClick={() => checkoutMutation.mutate('YEARLY')}
              className="btn-line w-full mt-5"
            >
              {checkoutMutation.isPending ? 'Processing...' : 'Choose Yearly (₹2,000)'}
            </button>
          </div>

          <div className="p-5 rounded-[8px] border-2 border-[var(--color-ink)] bg-[var(--color-cotton)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--color-ink)]">Founder Lifetime</span>
                <span className="coral-stamp">Best Value</span>
              </div>
              <div className="fig text-2xl font-semibold text-[var(--color-ink)] mt-2">
                ₹5,000 <span className="text-xs font-normal text-[var(--color-muted)]">one-time</span>
              </div>
              <ul className="mt-4 space-y-1.5 text-xs text-[var(--color-ink-2)]">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[var(--color-paid)]" strokeWidth={2} />
                  <span>Pay once, zero recurring renewals</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[var(--color-paid)]" strokeWidth={2} />
                  <span>All Pro Yearly features for life</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[var(--color-paid)]" strokeWidth={2} />
                  <span>Early access to new ATS portals</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              disabled={checkoutMutation.isPending}
              onClick={() => checkoutMutation.mutate('LIFETIME')}
              className="btn-ink w-full mt-5"
            >
              {checkoutMutation.isPending ? 'Processing...' : 'Choose Lifetime (₹5,000)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
