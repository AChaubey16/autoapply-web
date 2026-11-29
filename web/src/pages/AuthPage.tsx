import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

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
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/dashboard');
      } else {
        await signup(email, password, fullName);
        const selectedJob = searchParams.get('job');
        navigate(selectedJob ? `/onboarding?job=${encodeURIComponent(selectedJob)}` : '/onboarding');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-14 flex justify-center">
      <div className="stock-card w-full max-w-md p-6 sm:p-8">
        <div className="groove-well p-1 grid grid-cols-2 gap-1 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-1.5 text-sm font-medium rounded-[8px] cursor-pointer transition-colors ${
              mode === 'login'
                ? 'bg-[var(--color-cotton)] text-[var(--color-ink)] shadow-[var(--shadow-card)]'
                : 'text-[var(--color-muted)]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`py-1.5 text-sm font-medium rounded-[8px] cursor-pointer transition-colors ${
              mode === 'signup'
                ? 'bg-[var(--color-cotton)] text-[var(--color-ink)] shadow-[var(--shadow-card)]'
                : 'text-[var(--color-muted)]'
            }`}
          >
            Create account
          </button>
        </div>

        <h1 className="text-2xl font-semibold text-[var(--color-ink)]">
          {mode === 'login' ? 'Sign in to AutoApply' : 'Create your AutoApply account'}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--color-muted)]">
          {mode === 'login'
            ? 'Access your tailored resumes, pipeline queue, and extension sync.'
            : 'Create your account, then build a profile so we can find roles that fit you.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Mehta"
                className="field-input"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="field-input"
            />
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-[6px] border border-[var(--color-error)]/40 bg-[var(--color-error)]/10 text-xs text-[var(--color-error)]">
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-ink w-full">
            {submitting
              ? 'Working...'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
}
