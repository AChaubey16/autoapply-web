import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { PricingSection } from '@/components/PricingSection';
import snapshot from '@/data/jobSnapshot.json';

const fmt = new Intl.NumberFormat('en-IN');
const takenOn = new Date(`${snapshot.takenOn}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const hiringInIndia = snapshot.byCompany.filter((c) => c.indiaRoles > 0);
const topCompanies = hiringInIndia.slice(0, 10);
const maxCompany = topCompanies[0]?.indiaRoles ?? 1;
const maxCity = snapshot.byCity[0]?.roles ?? 1;
const families = snapshot.byFamily;
const providers = Array.from(new Set(snapshot.byCompany.map((c) => c.provider)));
const c0 = topCompanies[0]?.name ?? 'Paytm';
const c1 = topCompanies[1]?.name ?? 'Okta';
const c2 = topCompanies[2]?.name ?? 'MongoDB';
const c3 = topCompanies[3]?.name ?? 'Zscaler';

const STEPS = [
  { title: 'Sign up in seconds', body: 'Continue with Google or LinkedIn, or use your email. No card needed.' },
  { title: 'Upload your resume', body: 'PDF or DOCX. We read it and fill in your profile: experience, skills, education. You check and fix anything.' },
  { title: 'Say what you want', body: 'Target roles, cities, remote or office, expected pay and notice period. Matching follows these.' },
  { title: 'Get scored matches', body: 'Your dashboard lists matching roles with a score for each, the skills you have for it and the ones it asks for that you lack.' },
  { title: 'Apply your way', body: 'Open a match, check the tailored resume and submit with the form already filled. Or let auto-apply send your best matches each day.' },
];

const COMPARE = [
  ['Finding roles', 'Visit each company’s career page, again and again', `New roles from ${snapshot.companies} company boards, checked every 4 hours`],
  ['Deciding what fits', 'Read every description to see if you qualify', 'A match score for every role against your resume, best first'],
  ['Your resume', 'One resume sent to every job', 'A version tailored to each role, with a ready PDF'],
  ['Application forms', 'Type the same name, links and answers every time', 'The extension fills them; auto-apply can submit them'],
  ['Keeping track', 'A spreadsheet, or your memory', 'One pipeline: ready, applied, and the ones that need you'],
];

const GUARDS = [
  ['Off until you turn it on', 'Auto-apply never starts by itself. By default the extension fills the form and stops for you.'],
  ['Only roles you would take', 'It applies only to ready matches at or above the minimum match score you set.'],
  ['A daily limit you choose', 'Up to 25 applications a day, and never beyond what your plan allows.'],
  ['No spamming one company', 'One application per company in a run, and none to a company you applied to in the last 7 days.'],
  ['It stops when unsure', 'At a CAPTCHA, an empty required question or a missing resume, it stops and lists the job under Needs you.'],
  ['Nothing invented', 'Tailoring reorders and rewords what is already on your resume. Employers, dates and results stay as you wrote them.'],
  ['Every attempt logged', 'Your dashboard shows what was submitted, what stopped and why.'],
];

const FAQS = [
  ['What exactly does AutoApply do?', `It finds open roles on the job boards of ${snapshot.companies} companies, scores each one against your resume, prepares a tailored resume for your best matches, and fills (or, if you allow it, submits) the application form through our Chrome extension. Everything is tracked on your dashboard.`],
  ['Where do the jobs come from?', `Straight from the job boards of the companies on our list. Right now that is ${snapshot.companies} companies on ${providers.join(', ')}. Each board is checked every few hours, so roles are current, not reposted copies.`],
  ['How is the match score worked out?', 'Your resume and each job description are turned into a numeric fingerprint of what they are about. The closer the two are, the higher the score. Your filters for target role, city and remote work are applied on top, so you only see roles you would actually take.'],
  ['Will it apply without my review?', 'Only if you turn on auto-apply. Without it, the extension fills the form and stops so you can check and submit on the employer’s site. With it on, it submits your ready matches above your minimum score, within your daily limit, and stops for anything it cannot answer.'],
  ['Which application sites does it work with?', 'The extension fills forms on Greenhouse, Lever, Ashby and Workday. Auto-apply submits on Greenhouse, Lever and Ashby; Workday’s multi-step forms stay with you.'],
  ['Does it solve CAPTCHAs?', 'No. When a site shows a CAPTCHA, auto-apply stops and the job waits for you under Needs you.'],
  ['Does tailoring make up experience?', 'No. Tailoring reorders and rewords what is already on your resume to fit the role. Your employers, dates and achievements stay exactly as you wrote them.'],
  ['Do I need to install anything?', 'Browsing, matching and the resume checker work in the web app. To fill or submit applications you add the AutoApply extension to Chrome and sign it in from the web app.'],
  ['Why only some companies?', 'We add a company only after checking that its job board answers and lists open roles. The list grows every week. Fewer, real jobs beat a big number full of stale listings.'],
  ['What do the numbers on this page mean?', `They are a snapshot of the open roles on those boards, taken on ${takenOn}. Role and city counts cover roles in India and remote roles.`],
];

function Score({ value, top }: { value: number; top?: boolean }) {
  return <span className={`lp-score${top ? ' is-top' : ''}`}>{value}<small>%</small></span>;
}

function MatchMock() {
  return (
    <figure className="lp-panel" aria-label="Example of a scored match">
      <div className="lp-panel-bar"><b>Match details</b><span className="lp-muted">Example</span></div>
      <div className="lp-match">
        <Score value={91} top />
        <div>
          <b className="lp-match-title">Backend Engineer, Payments</b>
          <span className="lp-muted">{c0}, Bengaluru, hybrid</span>
          <span className="lp-meter" aria-hidden="true"><i style={{ transform: 'scaleX(0.91)' }} /></span>
        </div>
      </div>
      <dl className="lp-match-skills">
        <div><dt>You have</dt><dd>{['Go', 'PostgreSQL', 'Kafka', 'Redis'].map((k) => <span className="tag" key={k}>{k}</span>)}</dd></div>
        <div><dt>It also asks for</dt><dd>{['gRPC'].map((k) => <span className="tag tag-miss" key={k}>{k}</span>)}</dd></div>
        <div><dt>Why it is on your list</dt><dd className="lp-muted">5 years of payments backend work, and Bengaluru is one of your cities.</dd></div>
      </dl>
    </figure>
  );
}

function TailorMock() {
  return (
    <figure className="lp-panel" aria-label="Example of a tailored resume">
      <div className="lp-panel-bar"><b>Tailored for Backend Engineer, Payments</b><span className="lp-muted">Example</span></div>
      <div className="lp-diff">
        <span className="lp-diff-label">Your resume</span>
        <p className="lp-diff-old">Software engineer with 5 years of experience across several backend projects.</p>
        <span className="lp-diff-label">For this role</span>
        <p className="lp-diff-new">Backend engineer, 5 years building <mark>payment pipelines</mark> in <mark>Go</mark> and <mark>PostgreSQL</mark> at high volume.</p>
        <span className="lp-diff-label">Skills, reordered for this role</span>
        <div className="lp-tags">{['Go', 'PostgreSQL', 'Kafka', 'Redis', 'Docker'].map((k) => <span className="tag" key={k}>{k}</span>)}</div>
      </div>
      <div className="lp-panel-foot"><span><b>PDF ready to attach</b></span><span>1 page, ATS-safe</span></div>
    </figure>
  );
}

function ExtMock() {
  return (
    <figure className="lp-panel lp-ext" aria-label="Example of the AutoApply extension">
      <div className="lp-panel-bar"><b>AutoApply extension</b><span className="lp-muted">Example</span></div>
      <div className="lp-ext-row"><span>Auto-apply</span><span className="lp-switch" aria-hidden="true"><i /></span></div>
      <div className="lp-ext-figs">
        <div><span className="lp-muted">Applied today</span><b>3 of 10</b></div>
        <div><span className="lp-muted">Need you</span><b>1</b></div>
        <div><span className="lp-muted">Minimum match</span><b>80%</b></div>
      </div>
      <div className="lp-ext-now">
        <span className="lp-muted">Now applying</span>
        <b>Platform Engineer at {c3}</b>
        <span className="lp-meter" aria-hidden="true"><i style={{ transform: 'scaleX(0.6)' }} /></span>
      </div>
      <div className="lp-ext-actions" aria-hidden="true">
        <span className="lp-fake-btn is-primary">Apply to ready matches now</span>
        <span className="lp-fake-btn">Stop</span>
      </div>
    </figure>
  );
}

const TRACK_ROWS = [
  { t: 'Backend Engineer, Payments', c: c0, s: 91, st: 'Applied', k: 'applied', src: 'Lever' },
  { t: 'Senior Software Engineer', c: c2, s: 87, st: 'Ready for review', k: 'ready', src: 'Greenhouse' },
  { t: 'Platform Engineer', c: c3, s: 82, st: 'Needs you', k: 'needs', src: 'Greenhouse' },
  { t: 'Site Reliability Engineer', c: c1, s: 79, st: 'Tailoring', k: 'ready', src: 'Greenhouse' },
];

/** The job tracker as it looks inside the app: the stage strip over the table. */
function TrackerMock({ big }: { big?: boolean }) {
  const stages: Array<[number, string]> = [[12, 'Matched'], [3, 'Tailoring'], [4, 'Ready for review'], [2, 'Approved'], [7, 'Applied'], [1, 'Needs you']];
  return (
    <figure className={`lp-panel lp-track${big ? ' is-big' : ''}`} aria-label="Example of the AutoApply job tracker">
      <div className="lp-panel-bar"><b>Job tracker</b><span className="lp-muted">Example</span></div>
      <ol className="lp-track-stages" aria-hidden="true">
        {stages.map(([n, label], i) => (
          <li key={label} data-on={i === 2 ? 'true' : undefined} data-needs={label === 'Needs you' ? 'true' : undefined}><b>{n}</b><span>{label}</span></li>
        ))}
      </ol>
      <table className="lp-mini">
        <thead><tr><th scope="col">Job position</th>{big && <th scope="col" className="lp-hide-s">Company</th>}<th scope="col">Match</th><th scope="col">Status</th>{big && <th scope="col" className="lp-hide-s">Applies on</th>}</tr></thead>
        <tbody>
          {TRACK_ROWS.slice(0, big ? 4 : 3).map((r, i) => (
            <tr key={r.t}>
              <th scope="row">{r.t}<span className={big ? 'lp-show-s' : undefined}>{r.c}</span></th>
              {big && <td className="lp-hide-s">{r.c}</td>}
              <td><Score value={r.s} top={i === 0} /></td>
              <td><span className="lp-status" data-kind={r.k}>{r.st}</span>{r.k === 'needs' && <em>Needs your answer: notice period</em>}</td>
              {big && <td className="lp-hide-s">{r.src}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const PRODUCT_TABS = [
  { key: 'track', label: 'Job tracker', view: <TrackerMock big /> },
  { key: 'match', label: 'Match scores', view: <MatchMock /> },
  { key: 'tailor', label: 'Tailored resumes', view: <TailorMock /> },
  { key: 'apply', label: 'Auto-apply', view: <ExtMock /> },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [productTab, setProductTab] = useState('track');

  return (
    <div className="lp">
      {/* Hero: centred, one action, then the product itself under tabs */}
      <section className="lp-hero lp-hero-c">
        <div className="container">
          <div className="lp-hero-copy">
            <h1>Your job search, on autopilot</h1>
            <p className="lead">
              Upload your resume once. AutoApply finds matching roles on company career pages, tailors your resume for each one, and fills or submits the application for you.
            </p>
            <div className="lp-actions">
              <Link to="/auth?mode=signup" className="btn-ink lp-btn">Sign up, it’s free</Link>
              <Link to="/jobs" className="btn-line lp-btn">Browse open roles</Link>
            </div>
            <ul className="lp-hero-facts">
              <li>No card needed</li>
              <li>{fmt.format(snapshot.openRoles)} open roles from {snapshot.companies} companies</li>
              <li>You decide what gets sent</li>
            </ul>
          </div>

          <div className="lp-product">
            <div className="lp-product-tabs" role="tablist" aria-label="See the product">
              {PRODUCT_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  id={`pt-${t.key}`}
                  aria-selected={productTab === t.key}
                  aria-controls="pt-panel"
                  onClick={() => setProductTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="lp-product-stage" id="pt-panel" role="tabpanel" aria-labelledby={`pt-${productTab}`}>
              {PRODUCT_TABS.find((t) => t.key === productTab)?.view}
            </div>
          </div>
        </div>
      </section>

      {/* Feature 1: matching */}
      <section className="lp-section" id="matching">
        <div className="container lp-split">
          <div className="lp-split-copy">
            <h2>Only the roles that fit you</h2>
            <p>
              Each job is scored against your whole resume, not just keywords. You see the score, the skills you already have for the role, the ones it asks for that you are missing, and why it made your list.
            </p>
            <ul className="lp-checks">
              <li>Roles read straight from {providers.join(', ')} boards</li>
              <li>Filters for target role, city, remote and pay</li>
              <li>Best fits first, weak ones left out</li>
              <li>Closed roles drop off on their own</li>
            </ul>
            <Link to="/auth?mode=signup" className="btn-ink lp-btn lp-split-cta">See your matches</Link>
          </div>
          <div className="lp-block" data-tone="moss"><MatchMock /></div>
        </div>
      </section>

      {/* Feature 2: tailoring */}
      <section className="lp-section" id="tailoring">
        <div className="container lp-split lp-split-flip">
          <div className="lp-block" data-tone="leaf"><TailorMock /></div>
          <div className="lp-split-copy">
            <h2>A resume made for each role</h2>
            <p>
              Recruiters and ATS filters look for the job’s own words. For every match we prepare a version of your resume that leads with what that role asks for, and you can compare it line by line with your original before anything is sent.
            </p>
            <ul className="lp-checks">
              <li>Summary and bullets reworded for the role</li>
              <li>Skills reordered so the right ones come first</li>
              <li>A single-page PDF, ready to attach</li>
              <li>Nothing invented, only your real experience</li>
            </ul>
            <Link to="/tools/ats-checker" className="btn-ink lp-btn lp-split-cta">Check your resume free</Link>
          </div>
        </div>
      </section>

      {/* Feature 3: the extension and auto-apply */}
      <section className="lp-section" id="auto-apply">
        <div className="container lp-split">
          <div className="lp-split-copy">
            <h2>Forms filled, or sent for you</h2>
            <p>
              The AutoApply Chrome extension fills application forms with your details, links, saved answers and the tailored PDF. Choose how far it goes:
            </p>
            <div className="lp-modes">
              <div>
                <h3>Review mode</h3>
                <p>It fills the form and stops. You check it and press submit on the employer’s site.</p>
              </div>
              <div>
                <h3>Auto-apply</h3>
                <p>Turn it on, set a minimum match and a daily limit, and it submits your best ready matches in background tabs while Chrome is open.</p>
              </div>
            </div>
            <p className="lp-muted">Fills Greenhouse, Lever, Ashby and Workday forms. Auto-apply submits on Greenhouse, Lever and Ashby.</p>
            <Link to="/auth?mode=signup" className="btn-ink lp-btn lp-split-cta">Start applying faster</Link>
          </div>
          <div className="lp-block" data-tone="clay"><ExtMock /></div>
        </div>
      </section>

      {/* Feature 4: tracking */}
      <section className="lp-section" id="tracking">
        <div className="container lp-split lp-split-flip">
          <div className="lp-block" data-tone="ink"><TrackerMock /></div>
          <div className="lp-split-copy">
            <h2>Every application in one place</h2>
            <p>
              Ditch the spreadsheet. Your job tracker shows every role by stage: matched, tailoring, ready for review, approved, applied, and the ones that need you. Open any job to see its description, your tailored resume and the application questions side by side.
            </p>
            <ul className="lp-checks">
              <li>Stage counts at the top, one click to filter</li>
              <li>Keyword match for every job, highlighted in the description</li>
              <li>A log of every auto-apply attempt and why it stopped</li>
              <li>Search and sort by match or newest</li>
            </ul>
            <Link to="/auth?mode=signup" className="btn-ink lp-btn lp-split-cta">Start tracking free</Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="lp-section" id="how-it-works">
        <div className="container">
          <div className="lp-head">
            <h2>How it works</h2>
            <p className="lead">From sign-up to your first match in about five minutes.</p>
          </div>
          <ol className="lp-steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="lp-step-n">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="lp-center"><Link to="/auth?mode=signup" className="btn-ink lp-btn">Upload resume, start free</Link></div>
        </div>
      </section>

      {/* Before and after */}
      <section className="lp-section lp-tint" id="compare">
        <div className="container">
          <div className="lp-head">
            <h2>Doing it yourself, and with AutoApply</h2>
            <p className="lead">The same search, without the repetitive parts.</p>
          </div>
          <div className="lp-compare-wrap">
            <table className="lp-compare">
              <thead><tr><th scope="col">The task</th><th scope="col">On your own</th><th scope="col" className="is-us">With AutoApply</th></tr></thead>
              <tbody>
                {COMPARE.map(([task, own, us]) => (
                  <tr key={task}><th scope="row">{task}</th><td>{own}</td><td className="is-us">{us}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Control */}
      <section className="lp-section" id="control">
        <div className="container lp-guard-grid">
          <div className="lp-head lp-guard-head">
            <h2>You stay in control</h2>
            <p className="lead">Applying for you only works if it never embarrasses you. These rules are built in.</p>
          </div>
          <ul className="lp-guards">
            {GUARDS.map(([t, b]) => (
              <li key={t}><h3>{t}</h3><p>{b}</p></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live data */}
      <section className="lp-ink" id="market">
        <div className="container">
          <div className="lp-head">
            <h2>Real roles, right now</h2>
            <p className="lead">Counted from the job boards we read on {takenOn}.</p>
          </div>
          <dl className="lp-figures">
            <div><dt>Open roles</dt><dd>{fmt.format(snapshot.openRoles)}</dd></div>
            <div><dt>In India</dt><dd>{fmt.format(snapshot.indiaRoles)}</dd></div>
            <div><dt>Remote</dt><dd>{fmt.format(snapshot.remoteRoles)}</dd></div>
            <div><dt>Companies, checked every 4 hours</dt><dd>{snapshot.companies}</dd></div>
          </dl>
        </div>
      </section>

      <section className="lp-section">
        <div className="container lp-tables">
          <table className="lp-table">
            <caption>Companies hiring most in India</caption>
            <thead><tr><th scope="col">Company</th><th scope="col">Board</th><th scope="col" className="lp-num">India roles</th></tr></thead>
            <tbody>
              {topCompanies.map((c) => (
                <tr key={c.name}>
                  <th scope="row">{c.name}</th>
                  <td>{c.provider}</td>
                  <td className="lp-num"><span className="lp-bar" aria-hidden="true"><i style={{ transform: `scaleX(${c.indiaRoles / maxCompany})` }} /></span><span className="fig">{c.indiaRoles}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="lp-table">
            <caption>Open roles by city</caption>
            <thead><tr><th scope="col">City</th><th scope="col" className="lp-num">Roles</th></tr></thead>
            <tbody>
              {snapshot.byCity.map((c) => (
                <tr key={c.name}>
                  <th scope="row">{c.name}</th>
                  <td className="lp-num"><span className="lp-bar" aria-hidden="true"><i style={{ transform: `scaleX(${c.roles / maxCity})` }} /></span><span className="fig">{c.roles}</span></td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><th scope="row">Plus remote roles</th><td className="lp-num"><span className="fig">{fmt.format(snapshot.remoteRoles)}</span></td></tr></tfoot>
          </table>
        </div>
      </section>

      {/* Role families */}
      <section className="lp-section lp-tint" id="roles">
        <div className="container">
          <div className="lp-head">
            <h2>Roles we cover</h2>
            <p className="lead">Open roles in India and remote, by role family. Click one to see them.</p>
          </div>
          <ul className="lp-index">
            {families.map((f) => (
              <li key={f.name}>
                <Link to={`/jobs?q=${encodeURIComponent(f.name)}`}><span>{f.name}</span><span className="fig">{fmt.format(f.roles)}</span></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Pricing */}
      <section className="lp-section" id="pricing">
        <div className="container">
          <div className="lp-head">
            <h2>Start free, upgrade when you need more</h2>
            <p className="lead">Plans in ₹. The free plan includes one full tailored application every month.</p>
          </div>
          <PricingSection />
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section lp-tint">
        <div className="container lp-faq">
          <div className="lp-faq-head">
            <h2>Questions, answered</h2>
            <Link to="/tools/ats-checker" className="lp-link">Try the free resume checker</Link>
          </div>
          <div className="lp-faq-list">
            {FAQS.map(([q, a], i) => (
              <div className="lp-faq-item" key={q}>
                <h3>
                  <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                    <span>{q}</span><ChevronDown size={20} aria-hidden="true" />
                  </button>
                </h3>
                {openFaq === i && <p>{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Close */}
      <section className="lp-ink lp-close">
        <div className="container lp-close-inner">
          <div>
            <h2>Stop refreshing ten career pages</h2>
            <p className="lead">Upload your resume and let the right roles come to you, scored, tailored and ready to send.</p>
          </div>
          <div className="lp-close-actions">
            <Link to="/auth?mode=signup" className="btn-ink lp-btn">Start free</Link>
            <span>No card needed</span>
          </div>
        </div>
      </section>
    </div>
  );
}
