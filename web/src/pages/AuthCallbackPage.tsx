import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { homePathFor, PageLoading } from '@/components/RouteGuards';

/**
 * Google / LinkedIn send the browser back here with our JWT in the URL
 * fragment. Store it, load the account, and go to the dashboard or onboarding.
 */
export function AuthCallbackPage() {
  const { completeOAuth } = useAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = params.get('token');
    // Drop the token from the address bar and history straight away.
    window.history.replaceState(null, '', window.location.pathname);

    if (!token) {
      setFailed(true);
      return;
    }
    completeOAuth(token)
      .then((user) => navigate(homePathFor(user), { replace: true }))
      .catch(() => setFailed(true));
  }, [completeOAuth, navigate]);

  if (!failed) return <PageLoading label="Signing you in" />;

  return (
    <div className="auth-layout container-page">
      <section className="auth-sheet sheet" aria-labelledby="callback-title">
        <h1 id="callback-title" className="auth-title">
          Sign-in did not finish
        </h1>
        <p className="auth-lead">
          The link may have expired. Start again and it should go through.
        </p>
        <Link to="/auth" className="btn-ink auth-submit">
          Back to sign in
        </Link>
      </section>
    </div>
  );
}
