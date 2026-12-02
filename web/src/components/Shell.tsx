import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1.5 rounded-[6px] text-sm font-medium transition-colors ${
    isActive
      ? 'bg-[var(--color-paper-2)] text-[var(--color-ink)]'
      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
  }`;

export function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = user
    ? [
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/jobs', label: 'Find jobs' },
        { to: '/tools/ats-checker', label: 'Resume checker' },
        { to: '/settings/billing', label: 'Plan' },
      ]
    : [
        { to: '/jobs', label: 'Find jobs' },
        { to: '/pricing', label: 'Pricing' },
        { to: '/tools/ats-checker', label: 'Resume checker' },
      ];
  const navLinks = links.map((l) => (
    <NavLink key={l.to} to={l.to} className={navLinkClass}>
      {l.label}
    </NavLink>
  ));

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <header className="site-header sticky top-0 z-[var(--z-sticky-nav)] border-b border-[var(--color-rule)] bg-[var(--color-paper)]/95 backdrop-blur-xs">
        <div className="container-page h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to={user ? '/dashboard' : '/'}
              aria-label={user ? 'AutoApply, your dashboard' : 'AutoApply home'}
              className="flex items-center gap-2 text-[var(--color-ink)] font-semibold tracking-tight text-base"
            >
              <span className="brand-mark inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--color-board)] text-[var(--color-board-type)]">
                <BriefcaseBusiness className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span>autoapply<span className="brand-period">.</span></span>
            </Link>
            <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
              {navLinks}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden sm:inline text-sm text-[var(--color-muted)]">
                  {user.fullName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/auth', { replace: true });
                  }}
                  className="btn-card min-h-8 px-3 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)] px-2 py-1"
                >
                  Sign in
                </Link>
                <span className="india-pill">India <span>·</span> ₹ INR</span>
                <Link to="/auth?mode=signup" className="btn-ink min-h-9 px-4 text-sm">
                  Get started free
                </Link>
              </>
            )}
          </div>
        </div>
        <nav aria-label="Primary, compact" className="nav-row md:hidden">
          <div className="container-page">{navLinks}</div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      {!user && (
      <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 py-12 mt-16">
        <div className="container-page space-y-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 text-sm">
            <div className="col-span-2 sm:col-span-3 lg:col-span-2 space-y-3">
              <Link to="/" className="inline-flex items-center gap-2 font-semibold text-[var(--color-ink)]">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-[5px] bg-[var(--color-board)] text-[var(--color-board-type)]">
                  <BriefcaseBusiness className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <span>autoapply<span className="brand-period">.</span></span>
              </Link>
              <p className="text-xs text-[var(--color-ink-2)] max-w-sm leading-relaxed">
                Find work that fits. Discover roles across company career pages, tailor your resume to each opportunity and keep the final application in your hands.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[var(--color-ink)]">Explore</div>
              <ul className="space-y-2 text-xs text-[var(--color-muted)]">
                <li><Link to="/jobs" className="hover:text-[var(--color-ink)]">Find matching roles</Link></li>
                <li><Link to="/auth?mode=signup" className="hover:text-[var(--color-ink)]">Create your profile</Link></li>
                <li><Link to="/dashboard" className="hover:text-[var(--color-ink)]">Track applications</Link></li>
                <li><Link to="/pricing" className="hover:text-[var(--color-ink)]">Plans for your search</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[var(--color-ink)]">Free tools</div>
              <ul className="space-y-2 text-xs text-[var(--color-muted)]">
                <li><Link to="/tools/ats-checker" className="hover:text-[var(--color-ink)]">Resume keyword checker</Link></li>
                <li><Link to="/jobs" className="hover:text-[var(--color-ink)]">Company career pages</Link></li>
                <li><Link to="/auth?mode=signup" className="hover:text-[var(--color-ink)]">Application profile</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[var(--color-ink)]">Your account</div>
              <ul className="space-y-2 text-xs text-[var(--color-muted)]">
                <li><Link to="/auth" className="hover:text-[var(--color-ink)]">Sign in</Link></li>
                <li><Link to="/settings/billing" className="hover:text-[var(--color-ink)]">Billing settings</Link></li>
                <li><Link to="/pricing" className="hover:text-[var(--color-ink)]">Pricing in ₹ INR</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-[var(--color-rule)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--color-muted)]">
            <span>AutoApply · A calmer way to find your next role</span>
            <span>Made for job seekers across India</span>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
