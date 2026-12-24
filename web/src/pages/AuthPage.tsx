import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { ApiError, api, DEMO_MODE, oauthStartUrl, type SocialProvider } from '@/lib/api';
import { homePathFor } from '@/components/RouteGuards';

const OAUTH_ERRORS: Record<string, string> = {
  oauth: 'That sign-in did not finish. Try again, or use your email.',
  oauth_email: 'We need a verified email from that account. Try another way to sign in.',
};

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.6 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.39a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.9-1.75 2.98-4.33 2.98-7.33ZM12 22c2.7 0 4.96-.9 6.62-2.43l-3.23-2.5c-.9.6-2.05.95-3.39.95-2.6 0-4.81-1.76-5.6-4.12H3.07v2.58A10 10 0 0 0 12 22Zm-5.6-8.1a6 6 0 0 1 0-3.8V7.52H3.07a10 10 0 0 0 0 8.96l3.33-2.58ZM12 5.98c1.47 0 2.79.5 3.83 1.5l2.86-2.86A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.52l3.33 2.58C7.19 7.74 9.4 5.98 12 5.98Z"
      />
    </svg>
  );
}

function LinkedInGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05a3.74 3.74 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"
      />
    </svg>
  );
}

const PROVIDERS: Array<{ id: SocialProvider; label: string; Glyph: () => React.ReactElement }> = [
  { id: 'google', label: 'Continue with Google', Glyph: GoogleGlyph },
  { id: 'linkedin', label: 'Continue with LinkedIn', Glyph: LinkedInGlyph },
];

export function AuthPage() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<'login' | 'signup'>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'login'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(
    OAUTH_ERRORS[searchParams.get('error') ?? ''] ?? null
  );
  const [submitting, setSubmitting] = useState(false);

  const { data: providerInfo } = useQuery({
    queryKey: ['auth', 'providers'],
    queryFn: () => api.authProviders(),
    staleTime: 5 * 60 * 1000,
  });

  const next = searchParams.get('next');
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        navigate(user.hasMasterResume && safeNext ? safeNext : homePathFor(user), { replace: true });
      } else {
        await signup(email, password, fullName);
        const selectedJob = searchParams.get('job');
        navigate(
          selectedJob ? `/onboarding?job=${encodeURIComponent(selectedJob)}` : '/onboarding',
          { replace: true }
        );
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'We could not reach AutoApply. Check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const providerHelp = (id: SocialProvider): string | null => {
    if (!providerInfo) return null;
    if (providerInfo.providers.includes(id)) return null;
    return providerInfo.reachable
      ? 'Not switched on for this site yet'
      : 'Needs the AutoApply server running';
  };

  return (
    <div className="auth-layout container-page">
      <section className="auth-sheet sheet" aria-labelledby="auth-title">
        <div className="groove-well auth-switch" role="group" aria-label="Sign in or create an account">
          <button
            type="button"
            aria-pressed={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className="auth-switch-option"
          >
            Sign in
          </button>
          <button
            type="button"
            aria-pressed={mode === 'signup'}
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className="auth-switch-option"
          >
            Create account
          </button>
        </div>

        <h1 id="auth-title" className="auth-title">
          {mode === 'login' ? 'Welcome back' : 'Find roles that fit you'}
        </h1>
        <p className="auth-lead">
          {mode === 'login'
            ? 'Your matches and applications are waiting.'
            : 'Sign up, add your resume, and see how well each job fits.'}
        </p>

        <div className="auth-social">
          {PROVIDERS.map(({ id, label, Glyph }) => {
            const help = providerHelp(id);
            const disabled = Boolean(help);
            return (
              <div key={id} className="auth-social-item">
                <a
                  href={disabled ? undefined : oauthStartUrl(id)}
                  aria-disabled={disabled || undefined}
                  aria-describedby={help ? `help-${id}` : undefined}
                  className="btn-line auth-social-btn"
                  data-provider={id}
                  onClick={(e) => {
                    if (disabled) e.preventDefault();
                  }}
                >
                  <Glyph />
                  <span>{label}</span>
                </a>
                {help && (
                  <span id={`help-${id}`} className="auth-help">
                    {help}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="auth-divider">
          <span>or with your email</span>
        </div>

        <form onSubmit={handleSubmit} className="auth-form" noValidate={false}>
          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="field-input"
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="field-input"
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="auth-password-help"
              className="field-input"
            />
            <span id="auth-password-help" className="auth-help">
              At least 8 characters
            </span>
          </div>

          {error && (
            <p role="alert" className="flow-error">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-ink auth-submit">
            {submitting ? 'One moment' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        {DEMO_MODE && providerInfo && !providerInfo.reachable && (
          <p className="auth-demo-note">
            The AutoApply server is not running, so this preview keeps your account in this browser only.
          </p>
        )}
      </section>

      <aside className="auth-steps" aria-label="What happens after you sign in">
        <ol>
          <li>
            <span className="fig">1</span>
            <div>
              <h2>Add your resume</h2>
              <p>We read it and fill in your profile for you to check.</p>
            </div>
          </li>
          <li>
            <span className="fig">2</span>
            <div>
              <h2>Tell us what you want</h2>
              <p>Roles, cities, salary and notice period.</p>
            </div>
          </li>
          <li>
            <span className="fig">3</span>
            <div>
              <h2>See how each job fits</h2>
              <p>Every match is scored against your resume, best first.</p>
            </div>
          </li>
        </ol>
      </aside>
    </div>
  );
}
