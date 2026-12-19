import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ChevronDown,
  CircleCheck,
  FileText,
  Globe2,
  MapPin,
  ScanSearch,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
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

const FAQS = [
  ['Where do the jobs come from?', `Straight from the job boards of the companies on our list. Right now that is ${snapshot.companies} companies on ${providers.join(', ')}. Each board is checked every few hours, so roles are current, not reposted copies.`],
  ['How is the match score worked out?', 'Your resume and each job description are turned into a numeric fingerprint of what they are about. The closer the two are, the higher the score. Your filters for target role, city and remote work are applied on top, so you only see roles you would actually take.'],
  ['Will it apply without my review?', 'No. We tailor your resume and the browser extension fills the application form, then it stops so you can check everything and submit on the employer’s site. Nothing goes out under your name without you seeing it.'],
  ['Does tailoring make up experience?', 'No. Tailoring reorders and rewords what is already on your resume to fit the role. Your employers, dates and achievements stay exactly as you wrote them.'],
  ['Why only some companies?', 'We add a company only after checking that its job board answers and lists open roles. The list grows every week. Fewer, real jobs beat a big number full of stale listings.'],
  ['What do the numbers on this page mean?', `They are a snapshot of the open roles on those boards, taken on ${takenOn}. Role and city counts cover roles in India and remote roles.`],
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="lp">
      {/* Hero: one big live number, like a scoreboard */}
      <section className="lp-hero">
        <div className="lp-wrap lp-hero-inner">
          <h1>Jobs that fit your resume, straight from <span className="lp-accent">company career pages</span>.</h1>
          <p className="lp-lead">Upload your resume once. We read open roles from the companies’ own job boards, score each one against your experience, and line up the best fits for you to review.</p>
          <div className="lp-actions">
            <Link to="/auth?mode=signup" className="lp-btn lp-btn-primary">Upload resume, start free <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/jobs" className="lp-btn lp-btn-quiet">Browse open roles</Link>
          </div>
          <p className="lp-fine"><ShieldCheck size={15} aria-hidden="true" /> No card needed. You review every application before it goes out.</p>

          <div className="lp-board" aria-label="Job snapshot">
            <div className="lp-board-main">
              <span className="lp-board-label"><span className="lp-live" aria-hidden="true" /> Open roles on {takenOn}</span>
              <b className="lp-figure lp-board-big">{fmt.format(snapshot.openRoles)}</b>
              <span className="lp-board-sub">across {snapshot.companies} companies we check every 4 hours</span>
            </div>
            <dl className="lp-board-stats">
              <div><dt>In India</dt><dd className="lp-figure">{fmt.format(snapshot.indiaRoles)}</dd></div>
              <div><dt>Remote</dt><dd className="lp-figure">{fmt.format(snapshot.remoteRoles)}</dd></div>
              <div><dt>Cities</dt><dd className="lp-figure">{snapshot.byCity.length}</dd></div>
              <div><dt>Role families</dt><dd className="lp-figure">{families.length}</dd></div>
            </dl>
            <div className="lp-board-sources">
              <span>Read directly from</span>
              <ul>{providers.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      {/* Company strip */}
      <section className="lp-strip" aria-label="Companies hiring in India">
        <div className="lp-wrap">
          <p>Hiring in India this week</p>
          <ul>
            {hiringInIndia.slice(0, 14).map((c) => (
              <li key={c.name}><b>{c.name}</b><span className="lp-figure">{c.indiaRoles}</span></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Features, alternating */}
      <section className="lp-section">
        <div className="lp-wrap">
          <header className="lp-head lp-head-center">
            <h2>Fewer, better applications. Every one checked by you.</h2>
          </header>

          <div className="lp-feature">
            <div className="lp-feature-copy">
              <span className="lp-feature-icon"><Target size={20} aria-hidden="true" /></span>
              <h3>A match score for every role</h3>
              <p>Each job is scored against your whole resume, not just keywords. You see the score, the skills you already have for the role, and why it made your list.</p>
              <ul className="lp-ticks">
                <li><CircleCheck size={16} aria-hidden="true" /> Filters for target role, city and remote</li>
                <li><CircleCheck size={16} aria-hidden="true" /> Best fits first, weak ones left out</li>
              </ul>
            </div>
            <div className="lp-mock" aria-hidden="true">
              <div className="lp-mock-bar"><span>Your best matches</span><span>score</span></div>
              {[
                { t: 'Backend Engineer, Payments', c: topCompanies[0]?.name ?? 'Paytm', s: 91, k: ['Go', 'PostgreSQL', 'Kafka'] },
                { t: 'Senior Software Engineer', c: topCompanies[2]?.name ?? 'MongoDB', s: 87, k: ['Java', 'Distributed systems'] },
                { t: 'Platform Engineer', c: topCompanies[3]?.name ?? 'Zscaler', s: 82, k: ['Kubernetes', 'AWS'] },
              ].map((m) => (
                <div className="lp-mock-row" key={m.t}>
                  <b className="lp-figure lp-mock-score">{m.s}<small>%</small></b>
                  <div>
                    <div className="lp-mock-title">{m.t}</div>
                    <div className="lp-mock-meta">{m.c} · Bengaluru</div>
                    <div className="lp-meter"><i style={{ transform: `scaleX(${m.s / 100})` }} /></div>
                    <div className="lp-chips">{m.k.map((k) => <span key={k}>{k}</span>)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lp-feature lp-feature-flip">
            <div className="lp-feature-copy">
              <span className="lp-feature-icon"><ScanSearch size={20} aria-hidden="true" /></span>
              <h3>Straight from the source</h3>
              <p>No job aggregators in between. We read each company’s own job board on {providers.join(', ')}, so roles are live and the apply link goes to the employer.</p>
              <ul className="lp-ticks">
                <li><CircleCheck size={16} aria-hidden="true" /> Every board checked every 4 hours</li>
                <li><CircleCheck size={16} aria-hidden="true" /> Closed roles drop off on their own</li>
              </ul>
            </div>
            <div className="lp-mock" aria-hidden="true">
              <div className="lp-mock-bar"><span>Job boards we read</span><span>India roles</span></div>
              {hiringInIndia.slice(0, 6).map((c) => (
                <div className="lp-source-row" key={c.name}>
                  <span className="lp-source-dot" />
                  <span className="lp-source-name">{c.name}<small>{c.provider}</small></span>
                  <b className="lp-figure">{c.indiaRoles}</b>
                </div>
              ))}
            </div>
          </div>

          <div className="lp-feature">
            <div className="lp-feature-copy">
              <span className="lp-feature-icon"><FileText size={20} aria-hidden="true" /></span>
              <h3>A tailored resume for each role</h3>
              <p>For every match we prepare a version of your resume that leads with what that job asks for, and a PDF ready to attach. Then the extension fills the form and stops for your review.</p>
              <ul className="lp-ticks">
                <li><CircleCheck size={16} aria-hidden="true" /> Nothing invented, only your real experience</li>
                <li><CircleCheck size={16} aria-hidden="true" /> You press submit, every time</li>
              </ul>
            </div>
            <div className="lp-mock" aria-hidden="true">
              <div className="lp-mock-bar"><span>Tailored for Backend Engineer, Payments</span><span>ready</span></div>
              <div className="lp-resume">
                <b>Summary</b>
                <p>Backend engineer, 5 years building <mark>payment pipelines</mark> in <mark>Go</mark> and PostgreSQL at high volume.</p>
                <b>Skills, reordered for this role</b>
                <div className="lp-chips"><span>Go</span><span>PostgreSQL</span><span>Kafka</span><span>Redis</span><span>gRPC</span></div>
                <div className="lp-resume-foot"><BadgeCheck size={16} aria-hidden="true" /> Ready for your review</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="lp-section lp-tint" id="how-it-works">
        <div className="lp-wrap">
          <header className="lp-head lp-head-center">
            <h2>Three steps, about five minutes.</h2>
          </header>
          <ol className="lp-steps">
            <li><span className="lp-step-n lp-figure">1</span><FileText size={22} aria-hidden="true" /><h3>Upload your resume</h3><p>We read it and fill in your profile. Add the roles, cities and pay you want.</p></li>
            <li><span className="lp-step-n lp-figure">2</span><Sparkles size={22} aria-hidden="true" /><h3>We find and score roles</h3><p>New roles from every board are scored against your resume as soon as they appear.</p></li>
            <li><span className="lp-step-n lp-figure">3</span><Send size={22} aria-hidden="true" /><h3>Review and apply</h3><p>Open a match, check the tailored resume, and submit with the form already filled.</p></li>
          </ol>
          <div className="lp-center"><Link to="/auth?mode=signup" className="lp-btn lp-btn-primary">Upload resume, start free <ArrowRight size={18} aria-hidden="true" /></Link></div>
        </div>
      </section>

      {/* Market data */}
      <section className="lp-section" id="market">
        <div className="lp-wrap">
          <header className="lp-head">
            <h2>Where the roles are right now.</h2>
            <p className="lp-head-note">Counted from the job boards we read on {takenOn}. Updated as we add companies.</p>
          </header>
          <div className="lp-data">
            <div className="lp-panel">
              <h3><Building2 size={18} aria-hidden="true" /> Companies hiring most in India</h3>
              <ol className="lp-bars">
                {topCompanies.map((c) => (
                  <li key={c.name}>
                    <span className="lp-bar-label">{c.name}</span>
                    <span className="lp-bar"><i style={{ transform: `scaleX(${c.indiaRoles / maxCompany})` }} /></span>
                    <b className="lp-figure">{c.indiaRoles}</b>
                  </li>
                ))}
              </ol>
            </div>
            <div className="lp-panel">
              <h3><MapPin size={18} aria-hidden="true" /> Open roles by city</h3>
              <ol className="lp-bars">
                {snapshot.byCity.map((c) => (
                  <li key={c.name}>
                    <span className="lp-bar-label">{c.name}</span>
                    <span className="lp-bar lp-bar-alt"><i style={{ transform: `scaleX(${c.roles / maxCity})` }} /></span>
                    <b className="lp-figure">{c.roles}</b>
                  </li>
                ))}
              </ol>
              <p className="lp-panel-note"><Globe2 size={16} aria-hidden="true" /> Plus <b className="lp-figure">{fmt.format(snapshot.remoteRoles)}</b> remote roles.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="lp-wrap lp-band-wrap">
        <div className="lp-band">
          <h2>Stop refreshing ten career pages.</h2>
          <p>Upload your resume and let the right roles come to you, scored and ready to review.</p>
          <Link to="/auth?mode=signup" className="lp-btn lp-btn-light">Start free <ArrowRight size={18} aria-hidden="true" /></Link>
          <span className="lp-band-fine">No card needed</span>
        </div>
      </section>

      {/* Role directory */}
      <section className="lp-section" id="roles">
        <div className="lp-wrap">
          <header className="lp-head">
            <h2>Open roles by role family.</h2>
            <p className="lp-head-note">Roles in India and remote roles, from {snapshot.companies} companies.</p>
          </header>
          <ul className="lp-directory">
            {families.map((f) => (
              <li key={f.name}>
                <Link to={`/jobs?q=${encodeURIComponent(f.name)}`}>{f.name}<span className="lp-figure">{fmt.format(f.roles)}</span></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Pricing */}
      <section className="lp-section lp-tint" id="pricing">
        <div className="lp-wrap">
          <header className="lp-head lp-head-center">
            <h2>Start free. Upgrade when your search picks up.</h2>
            <p className="lp-head-note">Plans in ₹, no card needed to start.</p>
          </header>
          <PricingSection />
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section">
        <div className="lp-wrap lp-faq">
          <header className="lp-head">
            <h2>Good to know.</h2>
            <Link to="/tools/ats-checker" className="lp-link">Try the free resume checker <ArrowRight size={16} aria-hidden="true" /></Link>
          </header>
          <div className="lp-faq-list">
            {FAQS.map(([q, a], i) => (
              <div className="lp-faq-item" key={q}>
                <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span>{q}</span><ChevronDown size={18} aria-hidden="true" />
                </button>
                {openFaq === i && <p>{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
