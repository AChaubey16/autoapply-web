import { PricingSection } from '@/components/PricingSection';

const COMPARISON_ROWS = [
  {
    feature: 'Direct ATS board browsing (Greenhouse, Lever, Ashby)',
    free: 'Unlimited',
    yearly: 'Unlimited',
    lifetime: 'Unlimited',
  },
  {
    feature: 'ATS keyword gap checker',
    free: 'Unlimited',
    yearly: 'Unlimited',
    lifetime: 'Unlimited',
  },
  {
    feature: 'Tailored single-page PDF + auto-fill submissions',
    free: '1 / month',
    yearly: 'Unlimited (25/day cap)',
    lifetime: 'Unlimited (25/day cap)',
  },
  {
    feature: 'Chrome Extension auto-fill (Workday, Greenhouse, Lever, Ashby)',
    free: 'Included (1/mo)',
    yearly: 'Included',
    lifetime: 'Included',
  },
  {
    feature: 'Screening Q&A drafts + EEO vault',
    free: 'Included',
    yearly: 'Included',
    lifetime: 'Included',
  },
  {
    feature: 'Billing cycle',
    free: '₹0 forever',
    yearly: '₹2,000 / year',
    lifetime: '₹5,000 one-time',
  },
];

const PRICING_FAQ = [
  {
    q: 'What counts toward the 1 free monthly application?',
    a: 'Generating a tailored single-page PDF and approving it for submission consumes 1 monthly credit. Browsing jobs and running the ATS keyword checker are unlimited.',
  },
  {
    q: 'Why is there a 25/day cap on Pro Yearly and Founder Lifetime?',
    a: 'To protect your reputation with company ATS spam filters and avoid rate-limiting on Greenhouse, Lever, Ashby, and Workday.',
  },
  {
    q: 'How does Founder Lifetime work?',
    a: 'You pay ₹5,000 once via Razorpay or Dodo and keep full Pro access across every future job search with zero recurring charges.',
  },
  {
    q: 'Can I upgrade straight from the Chrome Extension or dashboard?',
    a: 'Yes. If you hit your monthly free limit while reviewing or auto-filling, both the web app and the extension link directly to checkout and refresh your quota immediately.',
  },
];

export function PricingPage() {
  return (
    <div className="container-page py-12 space-y-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-semibold text-[var(--color-ink)]">
          Pricing built for focused job searches
        </h1>
        <p className="mt-2 text-base text-[var(--color-ink-2)]">
          Try 1 full tailored resume and auto-fill submission free each month, or unlock unlimited daily tailoring.
        </p>
      </div>

      <PricingSection />

      <section className="stock-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--color-rule)] bg-[var(--color-paper)]">
          <h2 className="text-base font-semibold text-[var(--color-ink)]">
            Plan comparison
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--color-rule)] text-xs text-[var(--color-muted)]">
                <th className="py-3 px-6">Capability</th>
                <th className="py-3 px-6">Free Starter</th>
                <th className="py-3 px-6">Pro Yearly</th>
                <th className="py-3 px-6">Founder Lifetime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-rule)] text-xs sm:text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="py-3 px-6 font-medium text-[var(--color-ink)]">{row.feature}</td>
                  <td className="py-3 px-6 fig text-[var(--color-ink-2)]">{row.free}</td>
                  <td className="py-3 px-6 fig text-[var(--color-ink-2)]">{row.yearly}</td>
                  <td className="py-3 px-6 fig font-medium text-[var(--color-ink)]">{row.lifetime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stock-card p-6 divide-y divide-[var(--color-rule)]">
        <h2 className="text-base font-semibold text-[var(--color-ink)] pb-4">
          Common questions
        </h2>
        {PRICING_FAQ.map((item) => (
          <div key={item.q} className="py-4 first:pt-4 last:pb-0">
            <h3 className="text-sm font-medium text-[var(--color-ink)]">{item.q}</h3>
            <p className="mt-1 text-sm text-[var(--color-ink-2)]">{item.a}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
