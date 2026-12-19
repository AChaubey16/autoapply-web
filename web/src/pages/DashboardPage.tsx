import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ExternalLink, X } from 'lucide-react';
import { api, triggerQuotaExceeded } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useSubscriptionStatus } from '@/lib/useSubscriptionStatus';
import { MatchOverview } from '@/components/MatchOverview';
import { AutoApplyPanel } from '@/components/AutoApplyPanel';
import type { ApplicationStatus } from '@shared/types/api';

const STATUS_TABS: Array<{ label: string; value: string }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Ready for review', value: 'READY_FOR_REVIEW' },
  { label: 'Needs you', value: 'NEEDS_ATTENTION' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Applied', value: 'APPLIED' },
  { label: 'Tailoring', value: 'TAILORING' },
];

const STATUS_LABEL: Partial<Record<ApplicationStatus, string>> = {
  MATCHED: 'Matched',
  TAILORING: 'Tailoring',
  READY_FOR_REVIEW: 'Ready for review',
  NEEDS_ATTENTION: 'Needs you',
  APPROVED: 'Approved',
  APPLIED: 'Applied',
  REJECTED: 'Rejected',
  FAILED: 'Failed',
};

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: subStatus } = useSubscriptionStatus();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.applications({ status: statusFilter }),
    queryFn: () => api.listApplications({ status: statusFilter, size: 50 }),
  });
  const { data: autoApply } = useQuery({ queryKey: queryKeys.autoApply, queryFn: api.getAutoApplySettings });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: Extract<ApplicationStatus, 'APPROVED' | 'APPLIED' | 'REJECTED'>;
    }) => api.updateApplicationStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['auto-apply'] });
    },
  });

  const apps = data?.content ?? [];

  const telemetry = useMemo(() => {
    const readyCount = apps.filter((a) => a.status === 'READY_FOR_REVIEW').length;
    const appliedCount = apps.filter((a) => a.status === 'APPLIED').length;
    const avgScore =
      apps.length === 0
        ? 0
        : Math.round(
            (apps.reduce((sum, a) => sum + a.similarityScore, 0) / apps.length) * 100
          );
    return {
      matchedToday: apps.length,
      readyCount,
      appliedCount,
      avgScore,
    };
  }, [apps]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTableSectionElement>) => {
    if (apps.length === 0) return;
    if (e.key === 'j' || e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(apps.length - 1, i + 1));
    } else if (e.key === 'k' || e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      const target = apps[selectedIndex];
      if (target) navigate(`/applications/${target.id}`);
    }
  };

  return (
    <div className="container-page py-8 space-y-6">
      <MatchOverview />

      <AutoApplyPanel
        onShowNeedsYou={() => {
          setStatusFilter('NEEDS_ATTENTION');
          setSelectedIndex(0);
          document.getElementById('pipeline')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      <div id="pipeline" className="pipeline-head flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="pipeline-title">
            Application pipeline
          </h2>
          <p className="text-sm text-[var(--color-muted)]">
            Every match, from tailoring to applied. Ones auto-apply could not finish are under Needs you.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {subStatus?.planType === 'LIFETIME' ? (
            <Link
              to="/settings/billing"
              className="coral-stamp hover:opacity-80"
            >
              Lifetime Member
            </Link>
          ) : subStatus?.planType === 'YEARLY' ? (
            <Link
              to="/settings/billing"
              className="px-2.5 py-1 rounded-[6px] border border-[var(--color-rule-2)] bg-[var(--color-cotton)] fig text-xs text-[var(--color-ink-2)]"
            >
              Pro Yearly (Renews{' '}
              {subStatus.renewsAt
                ? new Date(subStatus.renewsAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Annual'}
              )
            </Link>
          ) : (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-[6px] border border-[var(--color-rule-2)] bg-[var(--color-cotton)]">
              <span className="fig text-xs text-[var(--color-ink-2)]">
                Free Plan: {subStatus?.remainingApplications ?? 1}/1 monthly application remaining
              </span>
              <button
                type="button"
                onClick={() => triggerQuotaExceeded()}
                className="btn-ink min-h-6 px-2.5 text-xs"
              >
                Upgrade
              </button>
            </div>
          )}

        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stock-card p-4">
          <div className="text-xs text-[var(--color-muted)]">Matched today</div>
          <div className="fig mt-1 text-2xl font-medium text-[var(--color-ink)]">
            {telemetry.matchedToday}
          </div>
        </div>
        <div className="stock-card p-4">
          <div className="text-xs text-[var(--color-muted)]">Ready for review</div>
          <div className="fig mt-1 text-2xl font-medium text-[var(--color-paid)]">
            {telemetry.readyCount}
          </div>
        </div>
        <div className="stock-card p-4">
          <div className="text-xs text-[var(--color-muted)]">Applied today / daily limit</div>
          <div className="fig mt-1 text-2xl font-medium text-[var(--color-ink)]">
            {autoApply ? `${autoApply.appliedToday} / ${autoApply.dailyLimit}` : telemetry.appliedCount}
          </div>
        </div>
        <div className="stock-card p-4">
          <div className="text-xs text-[var(--color-muted)]">Avg match score</div>
          <div className="fig mt-1 text-2xl font-medium text-[var(--color-ink)]">
            {telemetry.avgScore}%
          </div>
        </div>
      </div>

      <div className="stock-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="text-[var(--color-ink-2)]">
          <strong className="font-medium text-[var(--color-ink)]">Chrome Extension sync:</strong>{' '}
          Open any Greenhouse, Lever, Ashby, or Workday application tab and click{' '}
          <span className="fig">Sync JWT from Web Tab</span> in the AutoApply popup.
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link to="/onboarding" className="btn-card min-h-8 px-3 text-xs">
            Edit Resume &amp; Vault
          </Link>
          <Link to="/settings/billing" className="btn-card min-h-8 px-3 text-xs">
            Billing &amp; Quota
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setSelectedIndex(0);
                }}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-medium border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--color-board)] text-[var(--color-board-type)] border-[var(--color-board)]'
                    : 'bg-[var(--color-cotton)] text-[var(--color-ink-2)] border-[var(--color-rule-2)] hover:border-[var(--color-muted)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-[var(--color-muted)] hidden sm:flex items-center gap-2">
          <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-rule-2)] bg-[var(--color-cotton)] fig">
            j
          </kbd>
          <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-rule-2)] bg-[var(--color-cotton)] fig">
            k
          </kbd>
          <span>navigate</span>
          <kbd className="px-1.5 py-0.5 rounded border border-[var(--color-rule-2)] bg-[var(--color-cotton)] fig">
            Enter
          </kbd>
          <span>open review</span>
        </div>
      </div>

      <div className="stock-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-sm text-[var(--color-muted)]">Loading pipeline...</div>
        ) : apps.length === 0 ? (
          <div className="p-8 text-sm text-[var(--color-muted)]">
            No applications in this status.{' '}
            <Link to="/jobs" className="text-[var(--color-accent-2)] underline">
              Browse live jobs
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-rule)] text-xs font-medium text-[var(--color-muted)] bg-[var(--color-paper)]">
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Company</th>
                  <th className="py-2.5 px-4">Match</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody
                tabIndex={0}
                onKeyDown={handleKeyDown}
                className="divide-y divide-[var(--color-rule)] text-sm focus:outline-none"
              >
                {apps.map((app, idx) => {
                  const pct = Math.round(app.similarityScore * 100);
                  const isSelected = idx === selectedIndex;
                  return (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedIndex(idx)}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-[var(--color-paper-2)]/70'
                          : 'hover:bg-[var(--color-paper)]/50'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <Link
                          to={`/applications/${app.id}`}
                          className="font-medium text-[var(--color-ink)] hover:text-[var(--color-accent-2)]"
                        >
                          {app.jobTitle}
                        </Link>
                        <div className="text-xs text-[var(--color-muted)]">
                          {app.location}
                          {app.remote ? ' · Remote' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[var(--color-ink-2)] font-medium">
                        {app.companySlug}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`fig inline-block px-2 py-0.5 rounded-[4px] text-xs font-medium border ${
                            pct >= 85
                              ? 'border-[var(--color-success)]/40 text-[var(--color-success)] bg-[var(--color-success)]/10'
                              : 'border-[var(--color-rule-2)] text-[var(--color-ink-2)] bg-[var(--color-paper)]'
                          }`}
                        >
                          {pct}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-medium text-[var(--color-ink-2)]">
                          {STATUS_LABEL[app.status] ?? app.status}
                        </span>
                        {app.status === 'NEEDS_ATTENTION' && app.errorMessage && (
                          <div className="status-note">{app.errorMessage}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/applications/${app.id}`}
                            className="btn-card min-h-8 px-2.5 text-xs"
                          >
                            Review
                          </Link>
                          {app.status === 'READY_FOR_REVIEW' && (
                            <>
                              <button
                                type="button"
                                title="Approve"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  statusMutation.mutate({ id: app.id, status: 'APPROVED' });
                                }}
                                className="btn-ink min-h-8 px-2.5 text-xs"
                              >
                                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                title="Reject"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  statusMutation.mutate({ id: app.id, status: 'REJECTED' });
                                }}
                                className="btn-card min-h-8 px-2.5 text-xs"
                              >
                                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </button>
                            </>
                          )}
                          {app.status === 'NEEDS_ATTENTION' && (
                            <button
                              type="button"
                              title="I finished this application myself"
                              onClick={(e) => {
                                e.stopPropagation();
                                statusMutation.mutate({ id: app.id, status: 'APPLIED' });
                              }}
                              className="btn-ink min-h-8 px-2.5 text-xs"
                            >
                              Mark applied
                            </button>
                          )}
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Open ATS job"
                            className="p-1.5 text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </a>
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
    </div>
  );
}
