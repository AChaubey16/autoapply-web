import { useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserProfile } from '@shared/types/api';
import { useAuth } from '@/lib/auth';

/** Where a signed-in person belongs: their dashboard, or onboarding until a resume is in. */
export function homePathFor(user: UserProfile): string {
  return user.hasMasterResume ? '/dashboard' : '/onboarding';
}

export function PageLoading({ label = 'Opening your account' }: { label?: string }) {
  return (
    <div className="flow-loading" role="status" aria-live="polite">
      <span className="flow-loading-bar" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/** Pages for visitors only (landing, sign in): a signed-in person is sent to their home. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <PageLoading />;
  if (user) return <Navigate to={homePathFor(user)} replace />;
  return <>{children}</>;
}

/** Signed in, but the server did not answer: keep the session and offer another try. */
function ServerUnreachable() {
  const { refreshUser } = useAuth();
  const [trying, setTrying] = useState(false);
  const retry = async () => {
    setTrying(true);
    await refreshUser();
    setTrying(false);
  };
  return (
    <div className="jd">
      <div className="tk-empty" role="alert">
        <p>We could not reach AutoApply. You are still signed in.</p>
        <button type="button" className="btn-line" disabled={trying} onClick={() => void retry()}>
          {trying ? 'Trying…' : 'Try again'}
        </button>
      </div>
    </div>
  );
}

/**
 * Pages that need an account. `needsProfile` also sends anyone who has not
 * uploaded a resume to onboarding first.
 */
export function RequireAuth({
  children,
  needsProfile = false,
}: {
  children: ReactNode;
  needsProfile?: boolean;
}) {
  const { user, token, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <PageLoading />;
  if (!user && token) return <ServerUnreachable />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth?next=${next}`} replace />;
  }
  if (needsProfile && !user.hasMasterResume) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}
