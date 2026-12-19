import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { AutoApplyAttempt, AutoApplySettings } from '@shared/types/api';

const SCORE_OPTIONS = [0.7, 0.75, 0.8, 0.85, 0.9];
const PROVIDER_NAMES: Record<string, string> = { GREENHOUSE: 'Greenhouse', LEVER: 'Lever', ASHBY: 'Ashby' };

const OUTCOME_LABEL: Record<AutoApplyAttempt['outcome'], string> = {
  SUBMITTED: 'Submitted',
  NEEDS_ATTENTION: 'Needs you',
  FAILED: 'Needs you',
};

function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  return hours < 24 ? `${hours} h ago` : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Turn auto-apply on or off, set its limits, and see what it did. */
export function AutoApplyPanel({ onShowNeedsYou }: { onShowNeedsYou: () => void }) {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: queryKeys.autoApply, queryFn: api.getAutoApplySettings });
  const attemptsQuery = useQuery({ queryKey: queryKeys.autoApplyAttempts, queryFn: () => api.listAutoApplyAttempts(5) });
  const settings = settingsQuery.data;

  const [dailyDraft, setDailyDraft] = useState('');
  useEffect(() => {
    if (settings) setDailyDraft(String(settings.dailyLimit));
  }, [settings]);

  const save = useMutation({
    mutationFn: (next: Pick<AutoApplySettings, 'enabled' | 'minScore' | 'dailyLimit'>) => api.saveAutoApplySettings(next),
    onSuccess: (saved) => queryClient.setQueryData(queryKeys.autoApply, saved),
  });

  if (settingsQuery.isLoading) {
    return <section className="sheet autoapply" aria-busy="true"><p className="autoapply-muted">Loading auto-apply…</p></section>;
  }
  if (!settings) {
    const msg = settingsQuery.error instanceof ApiError ? settingsQuery.error.message : 'Could not load auto-apply settings.';
    return <section className="sheet autoapply"><p className="autoapply-muted">{msg}</p></section>;
  }

  const update = (patch: Partial<Pick<AutoApplySettings, 'enabled' | 'minScore' | 'dailyLimit'>>) =>
    save.mutate({ enabled: settings.enabled, minScore: settings.minScore, dailyLimit: settings.dailyLimit, ...patch });

  const commitDaily = () => {
    const n = Math.round(Number(dailyDraft));
    if (!Number.isFinite(n) || n < 1 || n > settings.maxDailyLimit) {
      setDailyDraft(String(settings.dailyLimit));
      return;
    }
    if (n !== settings.dailyLimit) update({ dailyLimit: n });
  };

  const boards = settings.supportedProviders.map((p) => PROVIDER_NAMES[p] ?? p).join(', ');
  const attempts = attemptsQuery.data ?? [];
  const saveError = save.error instanceof Error ? save.error.message : null;

  return (
    <section className="sheet autoapply" aria-labelledby="autoapply-title">
      <div className="autoapply-head">
        <div>
          <h2 id="autoapply-title">Auto-apply</h2>
          <p className="autoapply-muted">
            {settings.enabled
              ? `On. Your ready matches at ${Math.round(settings.minScore * 100)}% or higher are submitted for you.`
              : 'Off. Turn it on and the AutoApply extension submits your best matches for you.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Auto-apply"
          className="autoapply-switch"
          disabled={save.isPending}
          onClick={() => update({ enabled: !settings.enabled })}
        >
          <span aria-hidden="true" />
        </button>
      </div>

      <div className="autoapply-controls">
        <label>
          <span>Only roles matching at least</span>
          <select
            value={String(settings.minScore)}
            disabled={save.isPending}
            onChange={(e) => update({ minScore: Number(e.target.value) })}
          >
            {SCORE_OPTIONS.map((s) => <option key={s} value={String(s)}>{Math.round(s * 100)}%</option>)}
          </select>
        </label>
        <label>
          <span>At most per day (up to {settings.maxDailyLimit})</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={settings.maxDailyLimit}
            value={dailyDraft}
            disabled={save.isPending}
            onChange={(e) => setDailyDraft(e.target.value)}
            onBlur={commitDaily}
            onKeyDown={(e) => e.key === 'Enter' && commitDaily()}
          />
        </label>
      </div>
      {saveError && <p className="autoapply-error" role="alert">{saveError}</p>}

      <dl className="autoapply-stats">
        <div><dt>Applied today</dt><dd className="fig">{settings.appliedToday} of {settings.dailyLimit}</dd></div>
        <div><dt>Left today</dt><dd className="fig">{settings.remainingToday}</dd></div>
        <div>
          <dt>Need you</dt>
          <dd>
            {settings.needsAttention > 0
              ? <button type="button" className="autoapply-link fig" onClick={onShowNeedsYou}>{settings.needsAttention} to finish</button>
              : <span className="fig">0</span>}
          </dd>
        </div>
      </dl>

      {attempts.length > 0 && (
        <ol className="autoapply-log" aria-label="Recent auto-apply attempts">
          {attempts.map((a) => (
            <li key={a.id} data-outcome={a.outcome}>
              <span className="autoapply-dot" aria-hidden="true" />
              <span className="autoapply-log-what">
                <b>{OUTCOME_LABEL[a.outcome]}</b>
                {a.reason ? ` · ${a.reason}` : ''}
              </span>
              <time dateTime={a.createdAt}>{timeAgo(a.createdAt)}</time>
            </li>
          ))}
        </ol>
      )}

      <p className="autoapply-fine">
        Works on {boards} job boards, in background tabs while Chrome is open, with the AutoApply extension signed in.
        It never solves CAPTCHAs or guesses answers: those applications stop and wait for you here.
      </p>
    </section>
  );
}
