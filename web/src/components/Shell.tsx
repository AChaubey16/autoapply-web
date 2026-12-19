import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CreditCard, FileText, KanbanSquare, LogOut, ScanSearch, Search } from 'lucide-react';
import { useAuth } from '@/lib/auth';

const APP_LINKS = [
  { to: '/dashboard', label: 'Job tracker', icon: KanbanSquare },
  { to: '/jobs', label: 'Find jobs', icon: Search },
  { to: '/onboarding', label: 'Resume and profile', icon: FileText },
  { to: '/tools/ats-checker', label: 'Resume checker', icon: ScanSearch },
  { to: '/settings/billing', label: 'Plan and billing', icon: CreditCard },
];

const GUEST_LINKS = [
  { to: '/jobs', label: 'Find jobs' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/tools/ats-checker', label: 'Resume checker' },
];

/** Signed in: a left sidebar like a workspace. Signed out: the site bar and footer. */
export function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = () => {
    logout();
    navigate('/auth', { replace: true });
  };

  if (user) {
    const initial = (user.fullName || user.email || '?').trim().charAt(0).toUpperCase();
    return (
      <div className="ws">
        <aside className="ws-side" aria-label="Workspace">
          <Link to="/dashboard" className="site-brand ws-brand" aria-label="AutoApply, your job tracker">
            <span>Auto</span><b>Apply</b>
          </Link>
          <nav aria-label="Primary" className="ws-nav">
            {APP_LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/dashboard'}>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="ws-user">
            <span className="ws-avatar" aria-hidden="true">{initial}</span>
            <span className="ws-who">
              <b>{user.fullName || 'Your account'}</b>
              <span>{user.email}</span>
            </span>
            <button type="button" onClick={signOut} className="ws-out" aria-label="Sign out" title="Sign out">
              <LogOut size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </aside>

        <div className="ws-top">
          <Link to="/dashboard" className="site-brand" aria-label="AutoApply, your job tracker">
            <span>Auto</span><b>Apply</b>
          </Link>
          <button type="button" onClick={signOut} className="site-quiet">Sign out</button>
        </div>
        <nav aria-label="Primary, compact" className="ws-tabs">
          {APP_LINKS.map(({ to, label }) => (
            <NavLink key={to} to={to} end={to === '/dashboard'}>{label}</NavLink>
          ))}
        </nav>

        <main className="ws-main">{children}</main>
      </div>
    );
  }

  const navLinks = GUEST_LINKS.map((l) => (
    <NavLink key={l.to} to={l.to}>
      {l.label}
    </NavLink>
  ));

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <header className="site-header">
        <div className="container-page site-header-row">
          <div className="flex items-center gap-6">
            <Link to="/" aria-label="AutoApply home" className="site-brand">
              <span>Auto</span><b>Apply</b>
            </Link>
            <nav aria-label="Primary" className="site-nav site-nav-wide">
              {navLinks}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth" className="btn-line site-login">
              Log in
            </Link>
            <Link to="/auth?mode=signup" className="btn-ink">
              Sign up free
            </Link>
          </div>
        </div>
        <nav aria-label="Primary, compact" className="site-nav nav-row">
          <div className="container-page">{navLinks}</div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="site-footer">
        <div className="container-page">
          <div className="site-footer-grid">
            <div>
              <Link to="/" className="site-brand" aria-label="AutoApply home"><span>Auto</span><b>Apply</b></Link>
              <p className="site-footer-about">
                Jobs from company career pages, matched to your resume, tailored and applied for. Made for job seekers across India.
              </p>
            </div>
            <nav aria-label="Product">
              <h2>Product</h2>
              <ul>
                <li><Link to="/jobs">Find matching roles</Link></li>
                <li><Link to="/auth?mode=signup">Job tracker</Link></li>
                <li><Link to="/auth?mode=signup">Tailored resumes</Link></li>
                <li><Link to="/auth?mode=signup">Auto-apply extension</Link></li>
              </ul>
            </nav>
            <nav aria-label="Free tools">
              <h2>Free tools</h2>
              <ul>
                <li><Link to="/tools/ats-checker">Resume keyword checker</Link></li>
                <li><Link to="/jobs">Company career pages</Link></li>
              </ul>
            </nav>
            <nav aria-label="Account">
              <h2>Account</h2>
              <ul>
                <li><Link to="/auth?mode=signup">Sign up</Link></li>
                <li><Link to="/auth">Log in</Link></li>
                <li><Link to="/pricing">Pricing in ₹</Link></li>
              </ul>
            </nav>
          </div>
          <div className="site-footer-legal">
            <span>© 2026 AutoApply</span>
            <span>Made for job seekers across India</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
