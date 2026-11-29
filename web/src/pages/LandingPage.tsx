import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleCheck,
  FileCheck2,
  FileSearch,
  IndianRupee,
  MapPin,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UserRoundPlus,
} from 'lucide-react';
import { PricingSection } from '@/components/PricingSection';

const TRACKS = [
  { name: 'Technology', roles: 'Engineering · Data · IT', icon: '01' },
  { name: 'Product', roles: 'Product · Program · Strategy', icon: '02' },
  { name: 'Design', roles: 'UX · Visual · Research', icon: '03' },
  { name: 'Marketing', roles: 'Growth · Brand · Content', icon: '04' },
  { name: 'Finance', roles: 'Finance · Ops · Consulting', icon: '05' },
  { name: 'More roles', roles: 'Sales · HR · Support · Legal', icon: '06' },
];

const JOBS = [
  { company: 'Razorpay', role: 'Product Designer', place: 'Bengaluru · Hybrid', pay: '₹24–32 LPA', score: 94, mark: 'R', tone: 'rose' },
  { company: 'Zomato', role: 'Growth Marketing Manager', place: 'Gurugram · On-site', pay: '₹18–25 LPA', score: 89, mark: 'Z', tone: 'red' },
  { company: 'Google', role: 'Product Manager, Ads', place: 'Hyderabad · Hybrid', pay: '₹32–48 LPA', score: 86, mark: 'G', tone: 'blue' },
];

const FAQS = [
  ['How will AutoApply find jobs that fit me?', 'After you create an account, add your resume, skills, experience, target roles and preferences. The matching engine uses that profile to search job listings and rank roles that fit you. You can review a match before tailoring your resume or applying.'],
  ['Which roles can I search for?', 'Search across technology, product, design, marketing, finance, sales, operations, HR, customer support and other professional roles. Match quality depends on the information in your profile and the jobs available from supported career sites.'],
  ['How does the 50,000+ career site search work?', 'AutoApply is designed to discover openings across a broad network of company career pages. Listings are grouped by source and checked for duplicates so you can focus on roles that fit.'],
  ['Will it submit applications without my review?', 'No. Auto-fill prepares the form for you, then pauses so you can check your answers and submit on the employer’s site. CAPTCHA and final submission remain in your hands.'],
  ['Does it make up experience to improve my match?', 'No. Resume tailoring works from your profile and approved experience. It can reorder relevant details and align wording, but your employment history and achievements stay yours.'],
];

export function LandingPage() {
  const [activeTrack, setActiveTrack] = useState('Technology');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="landing-page">
      <section className="hero-wrap">
        <div className="hero-grid container-page">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" /> YOUR NEXT MOVE, MADE EASIER</div>
            <h1>Your experience.<br /><em>Your next role.</em></h1>
            <p className="hero-lead">Create your profile once. We match your resume, skills and target roles against jobs from company career pages across India, so relevant opportunities come to you.</p>
            <div className="hero-actions">
              <Link to="/auth?mode=signup" className="btn-hero">Create my free account <ArrowRight size={17} /></Link>
              <Link to="/jobs" className="btn-hero-quiet"><Search size={16} /> Explore jobs</Link>
            </div>
            <div className="hero-note"><ShieldCheck size={15} /> Sign up, add your details, and get a shortlist matched to you.</div>
            <div className="hero-proof">
              <div><b>50,000<sup>+</sup></b><span>company career pages</span></div>
              <div><b>Every role</b><span>from tech to finance</span></div>
              <div><b>₹ INR</b><span>built for job seekers in India</span></div>
            </div>
          </div>

          <div className="match-preview" aria-label="Preview of matched jobs">
            <div className="preview-topline"><span className="preview-kicker"><Sparkles size={14} /> MATCHED TO YOUR PROFILE</span><span className="preview-date">YOUR JOB MATCHES</span></div>
            <div className="preview-welcome"><div><div className="preview-hello">Good morning, Aarav</div><div className="preview-sub">Here are roles worth your time.</div></div><div className="avatar">AM</div></div>
            <div className="preview-search"><Search size={16} /><span>Product design, Bengaluru</span><span className="search-filter">Profile match <ChevronDown size={13} /></span></div>
            <div className="preview-results"><span>RANKED BY YOUR ROLE &amp; SKILLS</span><span>Why this match <ArrowUpRight size={13} /></span></div>
            {JOBS.map((job) => (
              <article className="preview-job" key={job.company}>
                <div className={`company-mark ${job.tone}`}>{job.mark}</div>
                <div className="preview-job-info"><div className="preview-job-title">{job.role}</div><div className="preview-company">{job.company} <span>·</span> <MapPin size={12} /> {job.place}</div><div className="job-tags"><span>{job.pay}</span><span>Full-time</span></div></div>
                <div className="match-score"><b>{job.score}%</b><span>match</span></div>
              </article>
            ))}
            <Link to="/jobs" className="preview-more">See all matching jobs <ArrowRight size={15} /></Link>
            <div className="match-foot"><CircleCheck size={14} /> Resume · Skills · Target role · Location</div>
          </div>
        </div>
      </section>

      <section className="trust-strip"><div className="container-page trust-inner"><span>Made for the way India works</span><div className="trust-roles"><span>Freshers</span><i /> <span>Career switchers</span><i /> <span>Experienced hires</span><i /> <span>Returning professionals</span></div></div></section>

      <section className="section-block container-page" id="roles">
        <div className="section-heading"><div><span className="eyebrow">ONE SEARCH, EVERY CAREER PATH</span><h2>Good work comes in<br />more than one shape.</h2></div><p>Tell us the roles you want and where you want to work. We use your resume and skills to bring relevant openings to the top.</p></div>
        <div className="track-layout">
          <div className="track-list" role="tablist" aria-label="Explore job categories">
            {TRACKS.map((track) => <button key={track.name} role="tab" aria-selected={activeTrack === track.name} className={`track-item ${activeTrack === track.name ? 'selected' : ''}`} onClick={() => setActiveTrack(track.name)}><span className="track-number">{track.icon}</span><span><b>{track.name}</b><small>{track.roles}</small></span><ArrowUpRight size={17} /></button>)}
          </div>
          <div className="track-panel"><div className="track-panel-top"><div className="panel-icon"><BriefcaseBusiness size={19} /></div><span>PERSONALISED JOB SEARCH</span><span className="panel-live"><i /> Profile based</span></div><h3>{activeTrack}, with room to grow.</h3><p>Your resume, skills and target role help rank relevant openings across career sites. Choose your locations and salary range to make the shortlist more useful.</p><div className="panel-chips"><span><MapPin size={13} /> Bengaluru</span><span><MapPin size={13} /> Mumbai</span><span><MapPin size={13} /> Hyderabad</span><span>Remote</span></div><div className="panel-stat"><div><b>50,000+</b><small>career pages to explore</small></div><div className="panel-divider" /><div><b>Your skills</b><small>matched to each role</small></div></div><Link to={`/jobs?q=${encodeURIComponent(activeTrack)}`} className="panel-link">Explore {activeTrack.toLowerCase()} roles <ArrowRight size={15} /></Link></div>
        </div>
      </section>

      <section className="workflow-band" id="how-it-works"><div className="container-page"><div className="workflow-heading"><span className="eyebrow">YOUR PROFILE IN, RELEVANT JOBS OUT</span><h2>Set your direction.<br /><em>We’ll find your fit.</em></h2></div><div className="steps-grid">
        <article className="step-card"><div className="step-icon"><UserRoundPlus size={20} /></div><span className="step-count">01 / SIGN UP</span><h3>Create your account</h3><p>Sign up with your name, email and password to start a personal job search.</p><div className="step-visual match-visual"><span>Your account</span><b>Ready</b><div className="score-track"><i style={{ width: '100%' }} /></div><small>Your search starts with you</small></div></article>
        <article className="step-card"><div className="step-icon"><FileText size={20} /></div><span className="step-count">02 / ADD YOUR DETAILS</span><h3>Build your job profile</h3><p>Upload your resume. Add skills, experience, target roles, locations and salary range.</p><div className="step-visual resume-visual"><span><FileCheck2 size={15} /> Your profile</span><div><Check size={14} /> Resume &amp; experience</div><div><Check size={14} /> Skills &amp; target roles</div><div className="resume-highlight"><MapPin size={13} /> Location · CTC · Work mode</div></div></article>
        <article className="step-card"><div className="step-icon"><Target size={20} /></div><span className="step-count">03 / GET MATCHED</span><h3>See jobs picked for you</h3><p>Our matching engine compares job requirements with your skills, experience and role preferences.</p><div className="step-visual match-visual"><span>Profile match</span><b>92%</b><div className="score-track"><i style={{ width: '92%' }} /></div><small>Skills · Experience · Role · Location</small></div></article>
        <article className="step-card"><div className="step-icon"><IndianRupee size={20} /></div><span className="step-count">04 / REVIEW &amp; APPLY</span><h3>Choose what feels right</h3><p>Review your matches, tailor your resume and fill forms faster. You submit each application.</p><div className="step-visual apply-visual"><div className="apply-header"><span>APPLICATION READY</span><CircleCheck size={16} /></div><div className="fake-field"><small>Target role</small><b>Product Designer</b></div><div className="fake-field"><small>Location</small><b>Bengaluru, India</b></div><div className="review-button">Review application <ArrowRight size={13} /></div></div></article>
      </div></div></section>

      <section className="privacy-row container-page"><div className="privacy-icon"><ShieldCheck size={22} /></div><div><h3>Your profile powers your matches.</h3><p>Your details help us find roles that fit. They are used to personalise your job search and application drafts.</p></div><Link to="/auth?mode=signup">Create your account <ArrowRight size={15} /></Link></section>

      <section className="pricing-block container-page" id="pricing"><div className="section-heading"><div><span className="eyebrow">START FREE, GROW WHEN YOU’RE READY</span><h2>A little help goes<br />a long way.</h2></div><p>Try the workflow on a real role first. Upgrade only if you need more applications during your search.</p></div><PricingSection /></section>

      <section className="faq-section"><div className="container-page faq-layout"><div><span className="eyebrow">GOOD QUESTIONS</span><h2>Clarity before<br />your next step.</h2><p>How matching, resume tailoring and auto-fill work.</p><Link to="/tools/ats-checker">Try the free resume checker <ArrowRight size={15} /></Link></div><div className="faq-list">{FAQS.map(([question, answer], index) => <article className={`faq-item ${openFaq === index ? 'open' : ''}`} key={question}><button onClick={() => setOpenFaq(openFaq === index ? null : index)} aria-expanded={openFaq === index}><span>{question}</span><ChevronDown size={17} /></button>{openFaq === index && <p>{answer}</p>}</article>)}</div></div></section>

      <section className="closing-cta container-page"><div className="closing-card"><div><span className="eyebrow">YOUR NEXT ROLE IS OUT THERE</span><h2>Let’s find the work<br />that fits you.</h2><p>Create an account, complete your profile and get your personalised shortlist.</p></div><Link to="/auth?mode=signup" className="btn-hero">Create my free account <ArrowRight size={17} /></Link><ArrowDownRight className="closing-mark" size={92} strokeWidth={0.8} /></div></section>
      <div className="landing-bottom-space" />
    </div>
  );
}
