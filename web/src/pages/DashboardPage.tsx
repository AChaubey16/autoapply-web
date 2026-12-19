import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, ExternalLink, Search, X } from 'lucide-react';
import { actionErrorMessage, api, triggerQuotaExceeded } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import { AutoApplyPanel } from '@/components/AutoApplyPanel';
import { STATUS_LABEL, PROVIDER, companyName } from '@/lib/jobs';
import type { ApplicationStatus, ApplicationSummary } from '@shared/types/api';

/** The pipeline, left to right, the way a job moves through it. */
const STAGES: Array<{ value: ApplicationStatus; label: string }> = [
  { value: 'MATCHED', label: 'Matched' },
  { value: 'TAILORING', label: 'Tailoring' },
  { value: 'READY_FOR_REVIEW', label: 'Ready for review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'NEEDS_ATTENTION', label: 'Needs you' },
];

function savedOn(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

type Sort = 'match' | 'newest';

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: subStatus } = useSubscriptionStatus();

  const [stage, setStage] = useState<ApplicationStatus | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('match');
  const [showArchived, setShowArchived] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.applications({ status: 'ALL' }),
    queryFn: () => api.listApplications({ status: 'ALL', size: 100 }),
  });
  const { data: autoApply } = useQuery({ queryKey: queryKeys.autoApply, queryFn: api.getAutoApplySettings });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Extract<ApplicationStatus, 'APPROVED' | 'APPLIED' | 'REJECTED'> }) =>
      api.updateApplicationStatus(id, status),
    onMutate: () => setActionError(null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['auto-apply'] });
    },
    onError: (err) => setActionError(actionErrorMessage(err)),
  });

  const all = data?.content ?? [];
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of all) c[a.status] = (c[a.status] ?? 0) + 1;
    return c;
  }, [all]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter((a) => {
      if (stage !== 'ALL' && a.status !== stage) return false;
      if (stage === 'ALL' && !showArchived && (a.status === 'REJECTED' || a.status === 'FAILED')) return false;
      if (!q) return true;
      return `${a.jobTitle} ${a.companySlug} ${a.location}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) =>
      sort === 'match' ? b.similarityScore - a.similarityScore : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [all, stage, query, sort, showArchived]);

  const archived = (counts.REJECTED ?? 0) + (counts.FAILED ?? 0);
  const needsYou = counts.NEEDS_ATTENTION ?? 0;

  const pickStage = (next: ApplicationStatus | 'ALL') => {
    setStage((cur) => (cur === next ? 'ALL' : next));
    setSelectedIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTableSectionElement>) => {
    if (rows.length === 0) return;
    if (e.key === 'j' || e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(rows.length - 1, i + 1));
    } else if (e.key === 'k' || e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      const target = rows[selectedIndex];
      if (target) navigate(`/applications/${target.id}`);
    }
  };

  const act = (e: React.MouseEvent, app: ApplicationSummary, status: Extract<ApplicationStatus, 'APPROVED' | 'APPLIED' | 'REJECTED'>) => {
    e.stopPropagation();
    statusMutation.mutate({ id: app.id, status });
  };

  return (
    <div className="tk">
      <header className="tk-head">
        <div>
          <h1 className="tk-title">Job tracker</h1>
          <p className="tk-lead">
            Every role matched to your resume, from matched to applied. Open one to see the job, your tailored resume and the application.
          </p>
        </div>
        <div className="tk-head-actions">
          {subStatus?.planType === 'LIFETIME' ? (
            <Link to="/settings/billing" className="coral-stamp">Lifetime member</Link>
          ) : subStatus?.planType === 'YEARLY' ? (
            <Link to="/settings/billing" className="coral-stamp">Pro yearly</Link>
          ) : (
            <span className="tk-plan">
              Free plan: {subStatus?.remainingApplications ?? 1} of 1 applications left this month
              <button type="button" onClick={() => triggerQuotaExceeded()} className="lp-link tk-upgrade">Upgrade</button>
            </span>
          )}
          <Link to="/jobs" className="btn-ink">Find more jobs</Link>
        </div>
      </header>

      {data?.isDemo && (
        <p className="tk-note">The server is offline, so these are sample roles to show how the tracker works.</p>
      )}
      {actionError && <p role="alert" className="jd-alert">{actionError}</p>}

      <section className={`tk-auto${autoOpen ? ' is-open' : ''}`} aria-label="Auto-apply">
        <button type="button" className="tk-auto-bar" aria-expanded={autoOpen} onClick={() => setAutoOpen((o) => !o)}>
          <span className="tk-auto-state" data-on={autoApply?.enabled ? 'true' : 'false'}>
            Auto-apply {autoApply?.enabled ? 'on' : 'off'}
          </span>
          {autoApply && (
            <span className="tk-auto-meta">
              {autoApply.enabled
                ? `${autoApply.appliedToday} of ${autoApply.dailyLimit} sent today, matches at ${Math.round(autoApply.minScore * 100)}% or higher`
                : 'Turn it on to send your best ready matches each day'}
            </span>
          )}
          {needsYou > 0 && <span className="tk-auto-need">{needsYou} need{needsYou === 1 ? 's' : ''} you</span>}
          <span className="tk-auto-open">
            {autoOpen ? 'Hide settings' : 'Settings'}
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </button>
        {autoOpen && (
          <div className="tk-auto-body">
            <AutoApplyPanel
              onShowNeedsYou={() => {
                setStage('NEEDS_ATTENTION');
                setAutoOpen(false);
                document.getElementById('tracker')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          </div>
        )}
      </section>

      <section id="tracker" className="tk-board" aria-label="Your jobs">
        <ol className="tk-stages" aria-label="Filter by stage">
          {STAGES.map((s) => (
            <li key={s.value}>
              <button
                type="button"
                aria-pressed={stage === s.value}
                onClick={() => pickStage(s.value)}
                className="tk-stage"
                data-kind={s.value === 'NEEDS_ATTENTION' ? 'needs' : undefined}
              >
                <b>{counts[s.value] ?? 0}</b>
                <span>{s.label}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className="tk-toolbar">
          <label className="tk-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Search your jobs</span>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              placeholder="Search by role, company or city"
            />
          </label>
          <div className="tk-toolbar-right">
            {stage !== 'ALL' && (
              <button type="button" className="tk-clear" onClick={() => setStage('ALL')}>
                Showing {STATUS_LABEL[stage]}, show all
              </button>
            )}
            {archived > 0 && stage === 'ALL' && (
              <label className="tk-check">
                <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
                Show {archived} not interested
              </label>
            )}
            <label className="tk-sort">
              <span>Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field-input">
                <option value="match">Best match</option>
                <option value="newest">Newest</option>
              </select>
            </label>
          </div>
        </div>

        <div className="tk-table-wrap">
          {isLoading ? (
            <p className="tk-empty">Loading your jobs…</p>
          ) : isError ? (
            <div className="tk-empty">
              <p>We could not load your jobs.</p>
              <button type="button" className="btn-line" onClick={() => void refetch()}>Try again</button>
            </div>
          ) : rows.length === 0 ? (
            <div className="tk-empty">
              <p>{all.length === 0 ? 'No matches yet. As companies post roles that fit your resume, they land here.' : 'No jobs here.'}</p>
              <Link to="/jobs" className="btn-line">Browse open roles</Link>
            </div>
          ) : (
            <table className="tk-table">
              <thead>
                <tr>
                  <th scope="col">Job position</th>
                  <th scope="col">Company</th>
                  <th scope="col">Match</th>
                  <th scope="col">Status</th>
                  <th scope="col">Applies on</th>
                  <th scope="col">Saved</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody tabIndex={0} onKeyDown={handleKeyDown} aria-label="Jobs, use j and k to move and Enter to open">
                {rows.map((app, idx) => {
                  const pct = Math.round(app.similarityScore * 100);
                  const name = companyName(app.companySlug);
                  return (
                    <tr
                      key={app.id}
                      className={idx === selectedIndex ? 'is-selected' : undefined}
                      onClick={() => navigate(`/applications/${app.id}`)}
                    >
                      <td>
                        <Link to={`/applications/${app.id}`} className="tk-role" onClick={(e) => e.stopPropagation()}>
                          {app.jobTitle}
                        </Link>
                        <span className="tk-sub">{app.location}{app.remote && !/remote/i.test(app.location) ? ', remote' : ''}</span>
                      </td>
                      <td>
                        <span className="tk-co">
                          <span className="tk-logo" aria-hidden="true">{name.charAt(0)}</span>
                          {name}
                        </span>
                      </td>
                      <td>
                        <span className="tk-match">
                          <b className={pct >= 85 ? 'is-strong' : undefined}>{pct}%</b>
                          <span className="tk-meter" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, app.similarityScore)})` }} /></span>
                        </span>
                      </td>
                      <td>
                        <span className="tk-status" data-status={app.status}>{STATUS_LABEL[app.status] ?? app.status}</span>
                        {app.status === 'NEEDS_ATTENTION' && app.errorMessage && <span className="tk-why">{app.errorMessage}</span>}
                      </td>
                      <td className="tk-sub-cell">{PROVIDER[app.atsProvider ?? ''] ?? app.atsProvider ?? 'Career page'}</td>
                      <td className="tk-sub-cell">{savedOn(app.createdAt)}</td>
                      <td>
                        <div className="tk-actions">
                          {app.status === 'READY_FOR_REVIEW' && (
                            <>
                              <button type="button" className="tk-icon" title="Approve" aria-label={`Approve ${app.jobTitle}`} onClick={(e) => act(e, app, 'APPROVED')}>
                                <Check size={16} strokeWidth={2} aria-hidden="true" />
                              </button>
                              <button type="button" className="tk-icon" title="Not interested" aria-label={`Not interested in ${app.jobTitle}`} onClick={(e) => act(e, app, 'REJECTED')}>
                                <X size={16} strokeWidth={2} aria-hidden="true" />
                              </button>
                            </>
                          )}
                          {app.status === 'NEEDS_ATTENTION' && (
                            <button type="button" className="btn-line tk-small" onClick={(e) => act(e, app, 'APPLIED')}>
                              Mark applied
                            </button>
                          )}
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="tk-icon"
                            title="Open the job post"
                            aria-label={`Open ${app.jobTitle} on the employer's site`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        {rows.length > 0 && (
          <p className="tk-foot">
            {rows.length} {rows.length === 1 ? 'job' : 'jobs'}. Use the extension on any Greenhouse, Lever, Ashby or Workday page to fill the form with your details.
          </p>
        )}
      </section>
    </div>
  );
}
