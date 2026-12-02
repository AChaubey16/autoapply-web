import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { queryKeys } from '@/lib/queryKeys';
import type { ApplicationSummary, MasterResumeJson } from '@shared/types/api';

const LEDGER_SIZE = 6;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Resume skills that the job's title or description names. */
export function skillsInJob(skills: string[], job: ApplicationSummary): string[] {
  const text = `${job.jobTitle} ${job.jobDescription ?? ''}`;
  return skills.filter((skill) => {
    const term = skill.trim();
    if (!term) return false;
    return new RegExp(`(^|[^a-z0-9+#])${escapeRegex(term)}([^a-z0-9+#]|$)`, 'i').test(text);
  });
}

function headline(resume: MasterResumeJson | null | undefined): string | null {
  const latest = resume?.experience[0];
  if (!latest) return null;
  return latest.company ? `${latest.title} at ${latest.company}` : latest.title;
}

function LedgerSkeleton() {
  return (
    <ol className="ledger" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li key={i} className="ledger-row ledger-row--skeleton">
          <span className="skeleton skeleton--score" />
          <span className="skeleton skeleton--line" />
        </li>
      ))}
    </ol>
  );
}

export function MatchOverview() {
  const { user } = useAuth();

  const resumeQuery = useQuery({
    queryKey: ['resume', 'me'],
    queryFn: () => api.getMyResume(),
  });
  const prefsQuery = useQuery({
    queryKey: [...queryKeys.preferences, 'saved'],
    queryFn: () => api.getSavedPreferences(),
  });
  const appsQuery = useQuery({
    queryKey: queryKeys.applications({ status: 'ALL' }),
    queryFn: () => api.listApplications({ status: 'ALL', size: 50 }),
  });

  const resume = resumeQuery.data ?? null;
  const prefs = prefsQuery.data ?? null;
  const skills = resume?.skills ?? [];

  const ledger = useMemo(() => {
    const apps = [...(appsQuery.data?.content ?? [])].filter((a) => a.status !== 'REJECTED');
    apps.sort((a, b) => b.similarityScore - a.similarityScore);
    return apps.slice(0, LEDGER_SIZE).map((app) => ({ app, shared: skillsInJob(skills, app) }));
  }, [appsQuery.data, skills]);

  const firstName = (resume?.name || user?.fullName || '').split(' ')[0];
  const total = appsQuery.data?.content.length ?? 0;
  const isSample = Boolean(appsQuery.data?.isDemo);

  return (
    <section className="overview" aria-labelledby="overview-title">
      <header className="overview-head">
        <h1 id="overview-title">{firstName ? `Good to see you, ${firstName}` : 'Your matches'}</h1>
        <p>
          {appsQuery.isLoading
            ? 'Checking your matches.'
            : total > 0
              ? `${total} ${total === 1 ? 'role matches' : 'roles match'} your resume. Best fits first.`
              : 'New roles are checked against your resume as they are posted.'}
        </p>
        {isSample && (
          <p className="overview-sample">
            The server is offline, so these are sample roles to show how matching looks.
          </p>
        )}
      </header>

      <div className="overview-grid">
        <section className="ledger-sheet sheet" aria-labelledby="ledger-title">
          <div className="ledger-head">
            <h2 id="ledger-title">Your best matches</h2>
            <span className="ledger-legend">Match score against your resume</span>
          </div>

          {appsQuery.isLoading ? (
            <LedgerSkeleton />
          ) : appsQuery.isError ? (
            <div className="ledger-state">
              <p>We could not load your matches.</p>
              <button type="button" className="btn-card" onClick={() => void appsQuery.refetch()}>
                Try again
              </button>
            </div>
          ) : ledger.length === 0 ? (
            <div className="ledger-state">
              <p>No matches yet. As companies post roles, the ones that fit your resume land here.</p>
              <Link to="/jobs" className="btn-card">
                Browse open roles
              </Link>
            </div>
          ) : (
            <ol className="ledger">
              {ledger.map(({ app, shared }) => {
                const pct = Math.round(app.similarityScore * 100);
                return (
                  <li key={app.id} className="ledger-row">
                    <span className="ledger-score fig" aria-label={`${pct} percent match`}>
                      {pct}
                      <small>%</small>
                    </span>
                    <div className="ledger-body">
                      <Link to={`/applications/${app.id}`} className="ledger-title">
                        {app.jobTitle}
                      </Link>
                      <span className="ledger-meta">
                        {app.companySlug}, {app.remote ? 'remote' : app.location}
                      </span>
                      <span className="ledger-bar" aria-hidden="true">
                        <i style={{ transform: `scaleX(${Math.min(1, Math.max(0, app.similarityScore))})` }} />
                      </span>
                      {skills.length > 0 && (
                        <div className="ledger-skills">
                          {shared.length > 0 ? (
                            <>
                              <span className="ledger-skills-label">
                                Uses {shared.length} of your {skills.length} skills
                              </span>
                              <ul className="chips">
                                {shared.slice(0, 5).map((s) => (
                                  <li key={s}>{s}</li>
                                ))}
                              </ul>
                            </>
                          ) : (
                            <span className="ledger-skills-label">
                              Matched on your experience rather than named skills
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <Link to={`/applications/${app.id}`} className="btn-card ledger-action">
                      Review
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="profile-sheet sheet" aria-labelledby="profile-title">
          {resumeQuery.isLoading ? (
            <div className="skeleton skeleton--block" aria-hidden="true" />
          ) : (
            <>
              <h2 id="profile-title">{resume?.name || user?.fullName}</h2>
              {headline(resume) && <p className="profile-headline">{headline(resume)}</p>}
              <p className="profile-contact">{resume?.email || user?.email}</p>

              <dl className="profile-facts">
                <div>
                  <dt>Looking for</dt>
                  <dd>{prefs?.targetRoles.length ? prefs.targetRoles.join(', ') : 'Not set yet'}</dd>
                </div>
                <div>
                  <dt>Where</dt>
                  <dd>
                    {prefs?.remoteOnly
                      ? 'Remote only'
                      : prefs?.locations.length
                        ? prefs.locations.join(', ')
                        : 'Not set yet'}
                  </dd>
                </div>
                {prefs && prefs.minSalary > 0 && (
                  <div>
                    <dt>Minimum CTC</dt>
                    <dd className="fig">₹{prefs.minSalary.toLocaleString('en-IN')}</dd>
                  </div>
                )}
              </dl>

              {skills.length > 0 && (
                <div className="profile-skills">
                  <h3>Skills from your resume</h3>
                  <ul className="chips">
                    {skills.slice(0, 12).map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              <Link to="/onboarding" className="btn-card profile-edit">
                Edit profile
              </Link>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
