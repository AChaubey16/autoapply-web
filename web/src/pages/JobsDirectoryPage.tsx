import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowUpRight, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/lib/auth';
import { JsonLdJobPosting } from '@/components/JsonLdJobPosting';
import type { AtsProvider } from '@shared/types/api';

const ATS_FILTERS: Array<{ label: string; value: string }> = [
  { label: 'All ATS', value: '' },
  { label: 'Greenhouse', value: 'GREENHOUSE' },
  { label: 'Lever', value: 'LEVER' },
  { label: 'Ashby', value: 'ASHBY' },
];

const ROLE_CHIPS = ['Backend', 'Distributed Systems', 'Full Stack', 'Infrastructure', 'Product'];

function formatDate(iso: string | null): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function atsLabel(provider: AtsProvider): string {
  return provider.charAt(0).toUpperCase() + provider.slice(1).toLowerCase();
}

export function JobsDirectoryPage() {
  const { companySlug } = useParams<{ companySlug?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [searchInput, setSearchInput] = useState('');
  const [queryText, setQueryText] = useState('');
  const [remoteOnly, setRemoteOnly] = useState<boolean | undefined>(undefined);
  const [atsFilter, setAtsFilter] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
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
    if (!user) {
      navigate(`/onboarding?job=${encodeURIComponent(jobId)}`);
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
            <h1 className="text-3xl sm:text-4xl font-semibold leading-tight text-[var(--color-ink)]">
              {companySlug
                ? `${companySlug} open engineering roles`
                : 'Live engineering roles across Greenhouse, Lever, and Ashby'}
            </h1>
            <p className="mt-3 text-base text-[var(--color-ink-2)]">
              Direct ATS listings indexed every hour. Check keyword fit or tailor a single-page resume before you apply.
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
                placeholder="Search role, stack, or location"
                aria-label="Search jobs"
                className="field-input pl-9"
              />
            </div>
            <button type="submit" className="btn-ink">
              Search
            </button>
            <Link to="/tools/ats-checker" className="btn-card">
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

      <section className="container-page mt-8">
        <div className="flex items-center justify-between mb-4 text-sm text-[var(--color-muted)]">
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
              Showing sample directory (connect backend at {import.meta.env.VITE_API_BASE_URL || 'localhost:8080'})
            </span>
          )}
        </div>

        <div className="stock-card overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-sm text-[var(--color-muted)]">Loading indexed roles...</div>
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
                  {jobs.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-[var(--color-paper)]/60 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-[var(--color-ink)]">{job.title}</div>
                        {job.department && (
                          <div className="text-xs text-[var(--color-muted)] mt-0.5">
                            {job.department}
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
                            className="btn-ink min-h-8 px-3 text-xs"
                          >
                            Tailor Resume &amp; Apply
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
                className="btn-card min-h-8 px-3 text-xs"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={data.last}
                onClick={() => setPage((p) => p + 1)}
                className="btn-card min-h-8 px-3 text-xs"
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
