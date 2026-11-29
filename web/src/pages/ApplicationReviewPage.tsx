import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ExternalLink } from 'lucide-react';
import { api, getCachedResume, triggerQuotaExceeded } from '@/lib/api';
import { DEFAULT_SCREENING_ANSWERS } from '@/lib/demoData';
import { queryKeys } from '@/lib/queryKeys';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import type { MasterResumeJson, ScreeningQuestionAnswer } from '@shared/types/api';

const JD_KEYWORDS = [
  'Go',
  'Java',
  'PostgreSQL',
  'Redis Streams',
  'idempotency',
  'Kubernetes',
  'Flyway',
  'pgvector',
  'observability',
  'gRPC',
];

export function ApplicationReviewPage() {
  const { id = 'app-001' } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { isFreeExhausted } = useSubscriptionStatus();

  const [centerTab, setCenterTab] = useState<'diff' | 'pdf'>('diff');
  const [answers, setAnswers] = useState<ScreeningQuestionAnswer[]>(DEFAULT_SCREENING_ANSWERS);
  const [approveNotice, setApproveNotice] = useState<string | null>(null);

  const { data: app, isLoading } = useQuery({
    queryKey: queryKeys.applicationDetail(id),
    queryFn: () => api.getApplicationDetail(id),
  });

  const approveMutation = useMutation({
    mutationFn: () => api.updateApplicationStatus(id, 'APPROVED'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      setApproveNotice(
        'Approved. Open the ATS tab and click Auto-Fill in the AutoApply Chrome extension.'
      );
      window.postMessage(
        { type: 'AUTOAPPLY_DISPATCH_AUTOFILL', applicationId: id, jobUrl: app?.jobUrl },
        '*'
      );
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

  const jdText =
    app?.jobDescription ??
    'Build fault-tolerant distributed ledger services in Java and Go. Experience with PostgreSQL, idempotency keys, Redis Streams, high-throughput event processing, and zero-downtime schema migrations required. Familiarity with Kubernetes and observability tooling preferred.';

  const keywordAnalysis = useMemo(() => {
    const resumeFlat = JSON.stringify(tailoredResume).toLowerCase();
    const matched: string[] = [];
    const missing: string[] = [];
    for (const kw of JD_KEYWORDS) {
      if (jdText.toLowerCase().includes(kw.toLowerCase())) {
        if (resumeFlat.includes(kw.toLowerCase())) matched.push(kw);
        else missing.push(kw);
      }
    }
    return { matched, missing };
  }, [jdText, tailoredResume]);

  if (isLoading) {
    return <div className="container-page py-12 text-sm text-[var(--color-muted)]">Loading workspace...</div>;
  }

  if (!app) {
    return (
      <div className="container-page py-12 text-sm text-[var(--color-muted)]">
        Application not found. <Link to="/dashboard" className="underline">Back to dashboard</Link>
      </div>
    );
  }

  return (
    <div className="container-page py-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-rule)] pb-4">
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="btn-card min-h-8 px-2.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Pipeline</span>
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-[var(--color-ink)]">
              {app.jobTitle} · {app.companySlug}
            </h1>
            <div className="text-xs text-[var(--color-muted)] flex items-center gap-3">
              <span>{app.location}</span>
              <span className="fig">Match {Math.round(app.similarityScore * 100)}%</span>
              <span className="fig">{app.status}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={app.jobUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-card min-h-9 px-3 text-xs"
          >
            <span>Open ATS form</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
          </a>
        </div>
      </div>

      {approveNotice && (
        <div className="p-3 rounded-[6px] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-xs text-[var(--color-success)] flex items-center justify-between">
          <span>{approveNotice}</span>
          <span className="coral-stamp">APPROVED</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Pane: Job Description with matched (green) & missing (amber) keywords */}
        <section className="stock-card p-5 lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">Job description</h2>
            <span className="fig text-xs text-[var(--color-muted)]">
              {keywordAnalysis.matched.length} matched / {keywordAnalysis.missing.length} missing
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">{jdText}</p>

          <div className="pt-3 border-t border-[var(--color-rule)] space-y-3">
            <div>
              <div className="text-xs font-medium text-[var(--color-success)] mb-1.5">
                Matched keywords
              </div>
              <div className="flex flex-wrap gap-1.5">
                {keywordAnalysis.matched.map((kw) => (
                  <span
                    key={kw}
                    className="fig px-2 py-0.5 text-xs rounded-[4px] bg-emerald-500/10 text-emerald-700 border border-emerald-500/30"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-amber-700 mb-1.5">
                Missing keywords
              </div>
              <div className="flex flex-wrap gap-1.5">
                {keywordAnalysis.missing.length === 0 ? (
                  <span className="text-xs text-[var(--color-muted)]">None detected.</span>
                ) : (
                  keywordAnalysis.missing.map((kw) => (
                    <span
                      key={kw}
                      className="fig px-2 py-0.5 text-xs rounded-[4px] bg-amber-500/15 text-amber-800 border border-amber-500/35"
                    >
                      {kw}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Center Pane: Tailored Single-Page PDF Sheet + Bullet Diff View */}
        <section className="stock-card p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="groove-well p-1 inline-flex gap-1">
              <button
                type="button"
                onClick={() => setCenterTab('diff')}
                className={`px-3 py-1 rounded-[8px] text-xs font-medium cursor-pointer ${
                  centerTab === 'diff'
                    ? 'bg-[var(--color-cotton)] text-[var(--color-ink)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--color-muted)]'
                }`}
              >
                Bullet Diff
              </button>
              <button
                type="button"
                onClick={() => setCenterTab('pdf')}
                className={`px-3 py-1 rounded-[8px] text-xs font-medium cursor-pointer ${
                  centerTab === 'pdf'
                    ? 'bg-[var(--color-cotton)] text-[var(--color-ink)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--color-muted)]'
                }`}
              >
                Single-Page PDF
              </button>
            </div>
            <span className="fig text-xs text-[var(--color-muted)]">1 page · ATS-safe</span>
          </div>

          {centerTab === 'diff' ? (
            <div className="space-y-4">
              <div className="p-3 rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)]/60">
                <div className="text-xs font-medium text-[var(--color-muted)] mb-1">Summary</div>
                <p className="text-xs text-[var(--color-muted)] line-through">
                  {originalResume.summary}
                </p>
                <p className="mt-1.5 text-xs text-[var(--color-ink)] font-medium">
                  {tailoredResume.summary}
                </p>
              </div>

              {tailoredResume.experience.map((exp, idx) => {
                const origExp = originalResume.experience[idx];
                return (
                  <div key={idx} className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--color-ink)]">
                      {exp.title} · {exp.company}
                    </div>
                    {exp.bullets.map((bullet, bIdx) => {
                      const origBullet = origExp?.bullets[bIdx];
                      const changed = origBullet && origBullet !== bullet;
                      return (
                        <div
                          key={bIdx}
                          className="p-2.5 rounded-[6px] border border-[var(--color-rule)] text-xs space-y-1"
                        >
                          {changed && (
                            <div className="text-[var(--color-muted)] line-through">
                              − {origBullet}
                            </div>
                          )}
                          <div className={changed ? 'text-emerald-800 font-medium' : 'text-[var(--color-ink-2)]'}>
                            {changed ? `+ ${bullet}` : bullet}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ) : (
            <article className="bg-white border border-[var(--color-rule-2)] rounded-[4px] p-6 shadow-sm text-[#1a1a1a] space-y-4 text-xs leading-normal">
              <header className="border-b border-neutral-300 pb-2">
                <div className="text-base font-semibold">{tailoredResume.name}</div>
                <div className="text-neutral-600 fig">
                  {tailoredResume.email} · {tailoredResume.phone}
                </div>
              </header>
              <p className="text-neutral-800">{tailoredResume.summary}</p>
              <div>
                <div className="font-semibold border-b border-neutral-200 pb-0.5 mb-2">
                  Experience
                </div>
                {tailoredResume.experience.map((exp, idx) => (
                  <div key={idx} className="mb-3">
                    <div className="flex justify-between font-medium">
                      <span>
                        {exp.title} — {exp.company}
                      </span>
                      <span className="fig text-neutral-600">
                        {exp.startDate} – {exp.endDate}
                      </span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-neutral-800">
                      {exp.bullets.map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div>
                <div className="font-semibold border-b border-neutral-200 pb-0.5 mb-1">
                  Skills
                </div>
                <div className="text-neutral-800">{tailoredResume.skills.join(' · ')}</div>
              </div>
            </article>
          )}
        </section>

        {/* Right Pane: Custom Screening Questions + Approve & Auto-Fill */}
        <section className="stock-card p-5 lg:col-span-3 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">
            Screening questions
          </h2>

          <div className="space-y-4">
            {answers.map((item, idx) => (
              <div key={item.id} className="space-y-1.5">
                <label
                  htmlFor={`sq-${item.id}`}
                  className="block text-xs font-medium text-[var(--color-ink-2)]"
                >
                  {item.question}
                  {item.required && <span className="text-[var(--color-paid)]"> *</span>}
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
                  className="field-input text-xs resize-y"
                />
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--color-rule)] space-y-2">
            <button
              type="button"
              disabled={approveMutation.isPending}
              onClick={() => {
                if (isFreeExhausted) {
                  triggerQuotaExceeded();
                  return;
                }
                approveMutation.mutate();
              }}
              className="btn-ink w-full"
            >
              <Check className="h-4 w-4" strokeWidth={1.75} />
              <span>
                {approveMutation.isPending ? 'Approving...' : 'Approve & Auto-Fill'}
              </span>
            </button>
            <p className="text-[11px] text-[var(--color-muted)]">
              Marks status as APPROVED and stages payload for the Chrome extension. Submission stops before CAPTCHA.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
