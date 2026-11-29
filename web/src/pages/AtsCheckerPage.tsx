import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, AlertTriangle } from 'lucide-react';
import { DEMO_JOBS, DEMO_RESUME } from '@/lib/demoData';

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'and', 'any', 'are', 'because',
  'been', 'before', 'being', 'between', 'both', 'build', 'built', 'but', 'can', 'could',
  'experience', 'for', 'from', 'have', 'having', 'here', 'into', 'more', 'most', 'must', 'need',
  'other', 'our', 'out', 'over', 'preferred', 'required', 'should', 'strong', 'such', 'than',
  'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'under', 'using', 'very', 'want', 'well', 'were', 'what', 'when', 'where', 'which', 'while',
  'will', 'with', 'work', 'working', 'years', 'your',
]);

function extractTerms(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9][a-z0-9.+#/-]{1,28}/g) ?? [];
  const counts = new Map<string, number>();
  for (const token of matches) {
    const clean = token.replace(/^[./-]+|[./-]+$/g, '');
    if (clean.length < 2 || STOP_WORDS.has(clean) || /^\d+$/.test(clean)) continue;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 32)
    .map(([term]) => term);
}

const SAMPLE_RESUME_TEXT = `${DEMO_RESUME.summary}
Skills: ${DEMO_RESUME.skills.join(', ')}
${DEMO_RESUME.experience.flatMap((e) => e.bullets).join('\n')}`;

const PRESET_JDS = DEMO_JOBS.slice(0, 3);

export function AtsCheckerPage() {
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME_TEXT);
  const [jdText, setJdText] = useState(PRESET_JDS[0]?.description ?? '');

  const analysis = useMemo(() => {
    const jdTerms = extractTerms(jdText);
    const resumeLower = resumeText.toLowerCase();
    const matched: string[] = [];
    const missing: string[] = [];

    for (const term of jdTerms) {
      if (resumeLower.includes(term)) {
        matched.push(term);
      } else {
        missing.push(term);
      }
    }

    const total = jdTerms.length;
    const score = total === 0 ? 0 : Math.round((matched.length / total) * 100);

    const words = resumeText.trim().split(/\s+/).filter(Boolean).length;
    const quantifiedHits = (resumeText.match(/\b\d+[%kKmMsSxX+]?\b/g) ?? []).length;
    const checks = [
      {
        label: '1-page word budget (150–650 words)',
        passed: words >= 60 && words <= 650,
        detail: `${words} words`,
      },
      {
        label: 'Quantified impact figures present',
        passed: quantifiedHits >= 3,
        detail: `${quantifiedHits} metrics found`,
      },
      {
        label: 'Keyword overlap >= 60%',
        passed: score >= 60,
        detail: `${score}% overlap`,
      },
    ];

    return { matched, missing, score, total, checks };
  }, [resumeText, jdText]);

  return (
    <div className="pb-12">
      <section className="desk-surface border-b border-[var(--color-rule)] py-10">
        <div className="container-page flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold text-[var(--color-ink)]">
              ATS keyword gap checker
            </h1>
            <p className="mt-2 text-base text-[var(--color-ink-2)]">
              Compare your resume text against any job description locally in your browser. No account required.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--color-muted)]">Try sample JD:</span>
              {PRESET_JDS.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setJdText(job.description ?? '')}
                  className="px-2.5 py-1 rounded-[6px] border border-[var(--color-rule-2)] bg-[var(--color-cotton)] hover:border-[var(--color-ink)] cursor-pointer"
                >
                  {job.companySlug} · {job.title.split(',')[0]}
                </button>
              ))}
            </div>
          </div>
          <div className="stock-card px-5 py-3 flex items-center gap-4">
            <div>
              <div className="text-xs text-[var(--color-muted)]">Keyword coverage</div>
              <div className="fig text-2xl font-medium text-[var(--color-ink)]">
                {analysis.score}%
              </div>
            </div>
            <div className="h-8 w-px bg-[var(--color-rule)]" />
            <div className="text-xs text-[var(--color-muted)]">
              <div className="fig text-[var(--color-ink)]">{analysis.matched.length} matched</div>
              <div className="fig text-[var(--color-paid)]">{analysis.missing.length} missing</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stock-card p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label htmlFor="ats-resume" className="text-sm font-medium text-[var(--color-ink)]">
              Your resume text
            </label>
            <button
              type="button"
              onClick={() => setResumeText('')}
              className="text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              Clear
            </button>
          </div>
          <textarea
            id="ats-resume"
            rows={11}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste plain text from your resume"
            className="field-input font-mono text-xs leading-relaxed resize-y"
          />
        </div>

        <div className="stock-card p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label htmlFor="ats-jd" className="text-sm font-medium text-[var(--color-ink)]">
              Target job description
            </label>
            <button
              type="button"
              onClick={() => setJdText('')}
              className="text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              Clear
            </button>
          </div>
          <textarea
            id="ats-jd"
            rows={11}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste the job requirements and responsibilities"
            className="field-input font-mono text-xs leading-relaxed resize-y"
          />
        </div>
      </section>

      <section className="container-page mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="stock-card p-5 lg:col-span-2 space-y-6">
          <div>
            <h2 className="text-base font-medium text-[var(--color-ink)] mb-4">Term breakdown</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-success)] mb-2">
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Present in resume ({analysis.matched.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.matched.length === 0 ? (
                    <span className="text-xs text-[var(--color-muted)]">No overlapping terms yet.</span>
                  ) : (
                    analysis.matched.map((term) => (
                      <span
                        key={term}
                        className="fig px-2 py-0.5 text-xs rounded-[4px] bg-[var(--color-success)]/10 text-[var(--color-success)] border border-[var(--color-success)]/25"
                      >
                        {term}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-paid)] mb-2">
                  <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Missing from resume ({analysis.missing.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.missing.length === 0 ? (
                    <span className="text-xs text-[var(--color-muted)]">No missing terms detected.</span>
                  ) : (
                    analysis.missing.map((term) => (
                      <span
                        key={term}
                        className="fig px-2 py-0.5 text-xs rounded-[4px] bg-[var(--color-paid)]/10 text-[var(--color-paid)] border border-[var(--color-paid)]/25"
                      >
                        {term}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--color-rule)]">
            <h3 className="text-sm font-medium text-[var(--color-ink)] mb-3">
              Structural ATS readiness
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {analysis.checks.map((c) => (
                <div
                  key={c.label}
                  className="p-3 rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)]"
                >
                  <div className="font-medium text-[var(--color-ink)]">{c.label}</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="fig text-[var(--color-muted)]">{c.detail}</span>
                    <span className={c.passed ? 'text-[var(--color-success)] font-medium' : 'text-[var(--color-paid)] font-medium'}>
                      {c.passed ? 'Pass' : 'Review'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stock-card p-5 flex flex-col justify-between gap-4">
          <div>
            <span className="coral-stamp">1 free monthly credit</span>
            <h2 className="mt-3 text-lg font-medium text-[var(--color-ink)]">
              Auto-tailor your master resume for each role
            </h2>
            <p className="mt-1.5 text-sm text-[var(--color-ink-2)]">
              Upload your PDF or DOCX once, review the structured JSON, and generate single-page ATS PDFs with bullet diffs.
            </p>
          </div>
          <Link to="/onboarding" className="btn-ink w-full justify-between">
            <span>Upload resume &amp; start</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>
      </section>
    </div>
  );
}
