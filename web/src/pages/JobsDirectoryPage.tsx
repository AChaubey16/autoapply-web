import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import { api, triggerQuotaExceeded } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/lib/auth';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import { JsonLdJobPosting } from '@/components/JsonLdJobPosting';
import type { AtsProvider } from '@shared/types/api';

const ATS_FILTERS: Array<{ label: string; value: string }> = [
  { label: 'All ATS', value: '' },
  { label: 'Greenhouse', value: 'GREENHOUSE' },
  { label: 'Lever', value: 'LEVER' },
  { label: 'Ashby', value: 'ASHBY' },
];

const ROLE_CHIPS = ['Engineering', 'Product', 'Design', 'Marketing', 'Finance', 'Sales', 'Operations'];

function formatDate(iso: string | null): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function atsLabel(provider: AtsProvider): string {
  return provider.charAt(0).toUpperCase() + provider.slice(1).toLowerCase();
}

export function JobsDirectoryPage() {
  const { companySlug } = useParams<{ companySlug?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isFreeExhausted } = useSubscriptionStatus();

  const initialQ = searchParams.get('q') ?? '';
  const initialRemote = searchParams.get('remote') === 'true' ? true : undefined;
  const initialAts = searchParams.get('ats') ?? '';

  const [searchInput, setSearchInput] = useState(initialQ);
  const [queryText, setQueryText] = useState(initialQ);
  const [remoteOnly, setRemoteOnly] = useState<boolean | undefined>(initialRemote);
  const [atsFilter, setAtsFilter] = useState(initialAts);
  const [page, setPage] = useState(0);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.jobs({
      q: queryText || undefined,
      remote: remoteOnly,
      ats: atsFilter || undefined,
      companySlug,
      page,
    }),
    queryFn: () =>
      api.listJobs({
        q: queryText || undefined,
        remote: remoteOnly,
        ats: atsFilter || undefined,
        companySlug,
        page,
        size: 20,
      }),
    staleTime: 60_000,
  });

  const jobs = data?.content ?? [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    setQueryText(searchInput.trim());
  };

  const handleTailorApply = (jobId: string) => {
    if (isFreeExhausted) {
      triggerQuotaExceeded();
      return;
    }
    if (!user) {
      navigate(`/auth?mode=signup&job=${encodeURIComponent(jobId)}`);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="pb-12">
      <JsonLdJobPosting jobs={jobs} />

      <section className="desk-surface border-b border-[var(--color-rule)] py-10">
        <div className="container-page">
          <div className="max-w-3xl">
            <h1 className="app-title">
              {companySlug
                ? `Roles at ${companySlug}`
                : 'Find your next role across India'}
            </h1>
            <p className="mt-3 text-base text-[var(--color-ink-2)]">
              Explore opportunities across career sites. Check your fit, then tailor your application before you apply.
            </p>
          </div>

          <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-3xl">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-muted)]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Try ‘product designer’ or ‘finance, Mumbai’"
                aria-label="Search jobs"
                className="field-input pl-9"
              />
            </div>
            <button type="submit" className="btn-ink">
              Search
            </button>
            <Link to="/tools/ats-checker" className="btn-line">
              ATS Checker
            </Link>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-muted)] mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
              Filters
            </span>

            {ROLE_CHIPS.map((role) => {
              const active = queryText.toLowerCase() === role.toLowerCase();
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    const next = active ? '' : role;
                    setSearchInput(next);
                    setQueryText(next);
                    setPage(0);
                  }}
                  className={`px-2.5 py-1 rounded-[6px] text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-board)] text-[var(--color-board-type)] border-[var(--color-board)]'
                      : 'bg-[var(--color-cotton)] text-[var(--color-ink-2)] border-[var(--color-rule-2)] hover:border-[var(--color-muted)]'
                  }`}
                >
                  {role}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setRemoteOnly((prev) => (prev === true ? undefined : true));
                setPage(0);
              }}
              className={`px-2.5 py-1 rounded-[6px] text-xs font-medium border transition-colors cursor-pointer ${
                remoteOnly === true
                  ? 'bg-[var(--color-board)] text-[var(--color-board-type)] border-[var(--color-board)]'
                  : 'bg-[var(--color-cotton)] text-[var(--color-ink-2)] border-[var(--color-rule-2)] hover:border-[var(--color-muted)]'
              }`}
            >
              Remote only
            </button>

            <div className="groove-well p-0.5 inline-flex items-center gap-0.5 ml-auto">
              {ATS_FILTERS.map((f) => {
                const active = atsFilter === f.value;
                return (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => {
                      setAtsFilter(f.value);
                      setPage(0);
                    }}
                    className={`px-2.5 py-1 rounded-[8px] text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--color-cotton)] text-[var(--color-ink)] shadow-[var(--shadow-card)]'
                        : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="container-page mt-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--color-muted)] mr-1">Company boards:</span>
          {['razorpay', 'zomato', 'phonepe', 'freshworks'].map((slug) => (
            <Link
              key={slug}
              to={`/jobs/company/${slug}`}
              className={`px-2.5 py-1 rounded-[6px] border transition-colors ${
                companySlug === slug
                  ? 'bg-[var(--color-board)] text-[var(--color-board-type)] border-[var(--color-board)]'
                  : 'bg-[var(--color-cotton)] text-[var(--color-ink-2)] border-[var(--color-rule-2)] hover:border-[var(--color-muted)]'
              }`}
            >
              {slug}
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between text-sm text-[var(--color-muted)]">
          <div className="flex items-center gap-3">
            <span>
              <strong className="fig text-[var(--color-ink)] font-medium">
                {data?.totalElements ?? 0}
              </strong>{' '}
              open roles
            </span>
            {companySlug && (
              <Link to="/jobs" className="text-[var(--color-accent-2)] underline underline-offset-2">
                Clear company filter
              </Link>
            )}
          </div>
          {data?.isDemo && (
            <span className="text-xs text-[var(--color-muted)]">
              {import.meta.env.DEV
                ? `Showing sample directory (connect backend at ${import.meta.env.VITE_API_BASE_URL || 'localhost:8080'})`
                : 'Showing sample jobs'}
            </span>
          )}
        </div>

        <div className="stock-card overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-sm text-[var(--color-muted)]">Loading indexed roles…</div>
          ) : isError ? (
            <div role="alert" className="p-8 text-sm text-[var(--color-ink-2)] space-y-3">
              <p>We could not load jobs right now.</p>
              <button type="button" className="btn-line" onClick={() => void refetch()}>Try again</button>
            </div>
          ) : jobs.length === 0 ? (
            <div className="p-8 text-sm text-[var(--color-muted)]">
              No roles match your current filters. Clear search or switch ATS provider.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-rule)] text-xs font-medium text-[var(--color-muted)] bg-[var(--color-paper)]">
                    <th className="py-2.5 px-4">Role</th>
                    <th className="py-2.5 px-4">Company</th>
                    <th className="py-2.5 px-4">Location</th>
                    <th className="py-2.5 px-4">ATS</th>
                    <th className="py-2.5 px-4">Posted</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-rule)] text-sm">
                  {jobs.map((job) => {
                    const isExpanded = expandedJobId === job.id;
                    return (
                      <tr
                        key={job.id}
                        className="hover:bg-[var(--color-paper)]/60 transition-colors align-top"
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-[var(--color-ink)]">{job.title}</div>
                          {job.department && (
                            <div className="text-xs text-[var(--color-muted)] mt-0.5">
                              {job.department}
                            </div>
                          )}
                          {job.description && (
                            <div className="mt-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedJobId(isExpanded ? null : job.id)
                                }
                                className="inline-flex items-center gap-1 text-xs text-[var(--color-accent-2)] hover:underline cursor-pointer"
                              >
                                <span>{isExpanded ? 'Hide summary' : 'Preview requirements'}</span>
                                <ChevronDown
                                  className={`h-3 w-3 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                  strokeWidth={1.75}
                                />
                              </button>
                              {isExpanded && (
                                <p className="mt-2 text-xs text-[var(--color-ink-2)] max-w-xl leading-relaxed">
                                  {job.description}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Link
                            to={`/jobs/company/${encodeURIComponent(job.companySlug)}`}
                            className="font-medium text-[var(--color-ink-2)] hover:text-[var(--color-accent-2)] underline-offset-2 hover:underline"
                          >
                            {job.companySlug}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-[var(--color-ink-2)]">
                          <span>{job.location}</span>
                          {job.remote && (
                            <span className="ml-2 inline-block px-1.5 py-0.5 text-xs rounded-[4px] border border-[var(--color-rule-2)] text-[var(--color-muted)]">
                              Remote
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="fig text-xs text-[var(--color-muted)]">
                            {atsLabel(job.atsProvider)}
                          </span>
                        </td>
                        <td className="py-3 px-4 fig text-xs text-[var(--color-muted)]">
                          {formatDate(job.postedAt || job.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <a
                              href={job.jobUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] px-2 py-1"
                              title="Open original ATS posting"
                            >
                              <span>Source</span>
                              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleTailorApply(job.id)}
                              className="btn-line dash-btn"
                            >
                              Tailor Resume &amp; Apply
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {data && data.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="fig text-xs text-[var(--color-muted)]">
              Page {data.number + 1} of {data.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={data.first}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn-line min-h-8 px-3 text-xs"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={data.last}
                onClick={() => setPage((p) => p + 1)}
                className="btn-line min-h-8 px-3 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
