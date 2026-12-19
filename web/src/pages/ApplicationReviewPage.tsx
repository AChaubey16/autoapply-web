import { Fragment, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ExternalLink, Minus } from 'lucide-react';
import { actionErrorMessage, api, getCachedResume, triggerQuotaExceeded } from '@/lib/api';
import { DEFAULT_SCREENING_ANSWERS } from '@/lib/demoData';
import { queryKeys } from '@/lib/queryKeys';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import { PROVIDER, STATUS_LABEL, companyName } from '@/lib/jobs';
import type { ApplicationStatus, MasterResumeJson, ScreeningQuestionAnswer } from '@shared/types/api';

/** Common skills to look for in a description, on top of the ones on your resume. */
const COMMON_KEYWORDS = ['Go', 'Java', 'Python', 'TypeScript', 'React', 'PostgreSQL', 'Redis', 'Kafka', 'Kubernetes', 'Docker', 'AWS', 'GCP', 'gRPC', 'GraphQL', 'Terraform', 'observability', 'idempotency', 'microservices', 'SQL'];

const STEPS: Array<{ status: ApplicationStatus; label: string }> = [
  { status: 'MATCHED', label: 'Matched' },
  { status: 'TAILORING', label: 'Tailoring' },
  { status: 'READY_FOR_REVIEW', label: 'Ready for review' },
  { status: 'APPROVED', label: 'Approved' },
  { status: 'APPLIED', label: 'Applied' },
];

function stepIndex(status: ApplicationStatus): number {
  if (status === 'NEEDS_ATTENTION' || status === 'FAILED') return 3;
  const i = STEPS.findIndex((s) => s.status === status);
  return i < 0 ? 0 : i;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasTerm(text: string, term: string): boolean {
  return new RegExp(`(^|[^a-z0-9+#])${escapeRegex(term)}([^a-z0-9+#]|$)`, 'i').test(text);
}

type Tab = 'job' | 'resume' | 'questions';

export function ApplicationReviewPage() {
  const { id = 'app-001' } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { isFreeExhausted } = useSubscriptionStatus();

  const [tab, setTab] = useState<Tab>('job');
  const [resumeView, setResumeView] = useState<'changes' | 'preview'>('changes');
  const [answers, setAnswers] = useState<ScreeningQuestionAnswer[]>(DEFAULT_SCREENING_ANSWERS);
  const [approveNotice, setApproveNotice] = useState<string | null>(null);

  const [approveError, setApproveError] = useState<string | null>(null);

  const { data: app, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.applicationDetail(id),
    queryFn: () => api.getApplicationDetail(id),
  });

  const approveMutation = useMutation({
    mutationFn: () => api.updateApplicationStatus(id, 'APPROVED'),
    onMutate: () => setApproveError(null),
    onError: (err) => setApproveError(actionErrorMessage(err)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.applicationDetail(id) });
      setApproveNotice('Approved. Open the job post and press Auto-fill in the AutoApply extension, or let auto-apply send it.');
      window.postMessage({ type: 'AUTOAPPLY_DISPATCH_AUTOFILL', applicationId: id, jobUrl: app?.jobUrl }, '*');
    },
  });

  const originalResume = useMemo(() => getCachedResume(), []);
  const tailoredResume = useMemo<MasterResumeJson>(() => {
    if (!app?.tailoredResumeJson) return originalResume;
    try {
      return JSON.parse(app.tailoredResumeJson) as MasterResumeJson;
    } catch {
      return originalResume;
    }
  }, [app?.tailoredResumeJson, originalResume]);

  // Never invent a description: with none saved, the tab says so and links to the post.
  const jdText = app?.jobDescription?.trim() ?? '';

  const keywords = useMemo(() => {
    const candidates = Array.from(new Set([...(originalResume.skills ?? []), ...COMMON_KEYWORDS].map((k) => k.trim()).filter(Boolean)));
    const resumeFlat = JSON.stringify(tailoredResume);
    const matched: string[] = [];
    const missing: string[] = [];
    for (const kw of candidates) {
      if (!hasTerm(jdText, kw)) continue;
      if (hasTerm(resumeFlat, kw)) matched.push(kw);
      else missing.push(kw);
    }
    return { matched, missing };
  }, [jdText, tailoredResume, originalResume.skills]);

  /** The description with each keyword marked as one you have or one you lack. */
  const marked = useMemo(() => {
    const all = [...keywords.matched, ...keywords.missing].sort((a, b) => b.length - a.length);
    if (!jdText) return [];
    if (all.length === 0) return [jdText];
    const re = new RegExp(`(${all.map(escapeRegex).join('|')})`, 'gi');
    const have = new Set(keywords.matched.map((k) => k.toLowerCase()));
    return jdText.split(re).map((part, i) => {
      if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
      return (
        <mark key={i} className={have.has(part.toLowerCase()) ? 'jd-have' : 'jd-miss'}>
          {part}
        </mark>
      );
    });
  }, [jdText, keywords]);

  if (isLoading) {
    return <div className="jd"><p className="tk-empty">Loading the job…</p></div>;
  }

  if (isError) {
    return (
      <div className="jd">
        <div className="tk-empty">
          <p>We could not load this job.</p>
          <button type="button" className="btn-line" onClick={() => void refetch()}>Try again</button>
        </div>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="jd">
        <p className="tk-empty">
          This job is not in your tracker. <Link to="/dashboard" className="lp-link">Back to the job tracker</Link>
        </p>
      </div>
    );
  }

  const pct = Math.round(app.similarityScore * 100);
  const name = companyName(app.companySlug);
  const current = stepIndex(app.status);
  const needsYou = app.status === 'NEEDS_ATTENTION' || app.status === 'FAILED';
  const totalKw = keywords.matched.length + keywords.missing.length;
  const canApprove = app.status === 'READY_FOR_REVIEW' || app.status === 'MATCHED' || app.status === 'TAILORING';

  const approve = () => {
    if (isFreeExhausted) {
      triggerQuotaExceeded();
      return;
    }
    approveMutation.mutate();
  };

  return (
    <div className="jd">
      <Link to="/dashboard" className="jd-back">
        <ArrowLeft size={16} aria-hidden="true" />
        Job tracker
      </Link>

      <header className="jd-head">
        <span className="jd-logo" aria-hidden="true">{name.charAt(0)}</span>
        <div className="jd-head-main">
          <h1 className="jd-title">{app.jobTitle}</h1>
          <p className="jd-meta">
            {name}, {app.location}{app.remote && !/remote/i.test(app.location) ? ', remote' : ''}. Applies on {PROVIDER[app.atsProvider ?? ''] ?? 'the company career page'}.
          </p>
        </div>
        <div className="jd-head-side">
          <span className="jd-score" aria-label={`${pct} percent match with your resume`}>
            <b>{pct}%</b>
            <span>match</span>
          </span>
          <div className="jd-head-actions">
            <a href={app.jobUrl} target="_blank" rel="noreferrer" className="btn-line">
              Open job post
              <ExternalLink size={16} aria-hidden="true" />
            </a>
            {canApprove ? (
              <button type="button" className="btn-ink" disabled={approveMutation.isPending} onClick={approve}>
                <Check size={16} aria-hidden="true" />
                {approveMutation.isPending ? 'Approving…' : 'Approve and auto-fill'}
              </button>
            ) : (
              <span className="tk-status" data-status={app.status}>{STATUS_LABEL[app.status] ?? app.status}</span>
            )}
          </div>
        </div>
      </header>

      <ol className="jd-steps" aria-label="Where this application is">
        {STEPS.map((s, i) => (
          <li key={s.status} data-state={i < current ? 'done' : i === current ? (needsYou ? 'needs' : 'now') : 'next'} aria-current={i === current ? 'step' : undefined}>
            <span className="jd-step-dot" aria-hidden="true">{i < current ? <Check size={14} strokeWidth={2.5} /> : i + 1}</span>
            <span>{i === current && needsYou ? 'Needs you' : s.label}</span>
          </li>
        ))}
      </ol>

      {needsYou && app.errorMessage && (
        <p className="jd-alert"><b>Auto-apply stopped:</b> {app.errorMessage}. Answer it below, or finish the form yourself on the job post.</p>
      )}
      {approveNotice && <p className="jd-ok">{approveNotice}</p>}
      {approveError && <p role="alert" className="jd-alert">{approveError}</p>}

      <div className="jd-grid">
        <div className="jd-main">
          <div className="jd-tabs" role="tablist" aria-label="Job sections">
            {([
              ['job', 'Job description'],
              ['resume', 'Tailored resume'],
              ['questions', `Application questions (${answers.length})`],
            ] as Array<[Tab, string]>).map(([key, label]) => (
              <button key={key} type="button" role="tab" id={`tab-${key}`} aria-selected={tab === key} aria-controls={`panel-${key}`} onClick={() => setTab(key)}>
                {label}
              </button>
            ))}
          </div>

          {tab === 'job' && (
            <section id="panel-job" role="tabpanel" aria-labelledby="tab-job" className="jd-panel">
              {jdText ? (
                <>
                  <p className="jd-legend">
                    <mark className="jd-have">On your resume</mark>
                    <mark className="jd-miss">Missing from your resume</mark>
                  </p>
                  <p className="jd-text">{marked}</p>
                </>
              ) : (
                <p className="jd-text">
                  We did not save the description for this job.{' '}
                  <a href={app.jobUrl} target="_blank" rel="noreferrer" className="lp-link">Read it on the job post</a>.
                </p>
              )}
            </section>
          )}

          {tab === 'resume' && (
            <section id="panel-resume" role="tabpanel" aria-labelledby="tab-resume" className="jd-panel">
              <div className="jd-seg" role="group" aria-label="Resume view">
                <button type="button" aria-pressed={resumeView === 'changes'} onClick={() => setResumeView('changes')}>What changed</button>
                <button type="button" aria-pressed={resumeView === 'preview'} onClick={() => setResumeView('preview')}>Resume preview</button>
                <span className="jd-seg-note">One page, ATS-safe PDF</span>
              </div>

              {resumeView === 'changes' ? (
                <div className="jd-diff">
                  <div className="jd-diff-block">
                    <h3>Summary</h3>
                    {originalResume.summary !== tailoredResume.summary && <p className="jd-old">{originalResume.summary}</p>}
                    <p className="jd-new">{tailoredResume.summary}</p>
                  </div>
                  {tailoredResume.experience.map((exp, idx) => {
                    const origExp = originalResume.experience[idx];
                    return (
                      <div key={idx} className="jd-diff-block">
                        <h3>{exp.title}, {exp.company}</h3>
                        <ul>
                          {exp.bullets.map((bullet, bIdx) => {
                            const orig = origExp?.bullets[bIdx];
                            const changed = Boolean(orig && orig !== bullet);
                            return (
                              <li key={bIdx} data-changed={changed ? 'true' : undefined}>
                                {changed && <span className="jd-old">{orig}</span>}
                                <span className={changed ? 'jd-new' : undefined}>{bullet}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <article className="jd-paper" aria-label="Tailored resume preview">
                  <header>
                    <h3>{tailoredResume.name}</h3>
                    <p>{tailoredResume.email}, {tailoredResume.phone}</p>
                  </header>
                  <p>{tailoredResume.summary}</p>
                  <h4>Experience</h4>
                  {tailoredResume.experience.map((exp, idx) => (
                    <div key={idx} className="jd-paper-role">
                      <div><b>{exp.title}, {exp.company}</b><span>{exp.startDate} to {exp.endDate}</span></div>
                      <ul>{exp.bullets.map((b, bi) => <li key={bi}>{b}</li>)}</ul>
                    </div>
                  ))}
                  <h4>Skills</h4>
                  <p>{tailoredResume.skills.join(', ')}</p>
                </article>
              )}
            </section>
          )}

          {tab === 'questions' && (
            <section id="panel-questions" role="tabpanel" aria-labelledby="tab-questions" className="jd-panel">
              <p className="jd-hint">These answers go into the form when the extension fills it. Edit any of them for this job.</p>
              <div className="jd-questions">
                {answers.map((item, idx) => (
                  <div key={item.id}>
                    <label htmlFor={`sq-${item.id}`}>
                      {item.question}
                      {item.required && <span className="jd-req"> (required)</span>}
                    </label>
                    <textarea
                      id={`sq-${item.id}`}
                      rows={3}
                      value={item.answer}
                      onChange={(e) => {
                        const next = [...answers];
                        next[idx] = { ...item, answer: e.target.value };
                        setAnswers(next);
                      }}
                      className="field-input"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="jd-side" aria-label="How you match">
          <section className="jd-card">
            <h2>Keyword match</h2>
            <div className="jd-ratio">
              <b>{keywords.matched.length}</b>
              <span>of {totalKw} skills this job names are on your tailored resume</span>
            </div>
            <span className="tk-meter jd-ratio-meter" aria-hidden="true">
              <i style={{ transform: `scaleX(${totalKw ? keywords.matched.length / totalKw : 0})` }} />
            </span>
            <ul className="jd-kw">
              {keywords.matched.map((k) => (
                <li key={k} data-have="true"><Check size={14} strokeWidth={2.5} aria-hidden="true" />{k}<span className="sr-only">, on your resume</span></li>
              ))}
              {keywords.missing.map((k) => (
                <li key={k}><Minus size={14} strokeWidth={2.5} aria-hidden="true" />{k}<span className="sr-only">, missing</span></li>
              ))}
              {totalKw === 0 && <li className="jd-none">This description names none of the skills we look for.</li>}
            </ul>
          </section>

          <section className="jd-card">
            <h2>Next step</h2>
            {canApprove ? (
              <p>Check the tailored resume and the answers. Approve, and the extension fills the form on the job post.</p>
            ) : app.status === 'APPROVED' ? (
              <p>Approved. Open the job post and use Auto-fill, or auto-apply will send it within your daily limit.</p>
            ) : app.status === 'APPLIED' ? (
              <p>Applied. Watch your email for a reply from {name}.</p>
            ) : needsYou ? (
              <p>Auto-apply could not finish this one. Open the job post, finish the form, then mark it applied in the tracker.</p>
            ) : (
              <p>You marked this job as not interested.</p>
            )}
            <dl className="jd-facts">
              <div><dt>Status</dt><dd>{STATUS_LABEL[app.status] ?? app.status}</dd></div>
              <div><dt>Matched on</dt><dd>{new Date(app.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
              <div><dt>Resume</dt><dd>{app.resumePdfPath ? 'Tailored PDF ready' : 'Tailored for this role'}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
