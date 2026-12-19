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
    <div className="container-page app-page">
      <div className="app-head">
        <h1>Pricing built for focused job searches</h1>
        <p>
          Try 1 full tailored resume and auto-fill submission free each month, or go unlimited with daily tailoring.
        </p>
      </div>

      <PricingSection />

      <section aria-labelledby="compare-title">
        <h2 id="compare-title" className="app-section-title">Plan comparison</h2>
        <div className="overflow-x-auto">
          <table className="sheet-table">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">Free Starter</th>
                <th scope="col">Pro Yearly</th>
                <th scope="col">Founder Lifetime</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <th scope="row">{row.feature}</th>
                  <td>{row.free}</td>
                  <td>{row.yearly}</td>
                  <td className="font-semibold text-[var(--color-ink)]">{row.lifetime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="pricing-faq-title">
        <h2 id="pricing-faq-title" className="app-section-title">Common questions</h2>
        <div className="qa-list">
          {PRICING_FAQ.map((item) => (
            <div key={item.q}>
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
