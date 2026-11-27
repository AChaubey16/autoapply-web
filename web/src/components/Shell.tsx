import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FileText, LogOut } from 'lucide-react';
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

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <header className="sticky top-0 z-[var(--z-sticky-nav)] border-b border-[var(--color-rule)] bg-[var(--color-paper)]/95 backdrop-blur-xs">
        <div className="container-page h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to="/jobs"
              className="flex items-center gap-2 text-[var(--color-ink)] font-semibold tracking-tight text-base"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[var(--color-board)] text-[var(--color-board-type)]">
                <FileText className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span>AutoApply</span>
            </Link>
            <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
              <NavLink to="/jobs" className={navLinkClass}>
                Jobs
              </NavLink>
              <NavLink to="/tools/ats-checker" className={navLinkClass}>
                ATS Checker
              </NavLink>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/onboarding" className={navLinkClass}>
                Onboarding
              </NavLink>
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
                    navigate('/jobs');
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
                <Link to="/onboarding" className="btn-ink min-h-8 px-3.5 text-sm">
                  Start setup
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] py-8 mt-16">
        <div className="container-page flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[var(--color-muted)]">
          <div className="flex items-center gap-4">
            <span className="font-medium text-[var(--color-ink)]">AutoApply</span>
            <span>Greenhouse, Lever, Ashby, and Workday pipeline</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/jobs" className="hover:text-[var(--color-ink)]">
              Directory
            </Link>
            <Link to="/tools/ats-checker" className="hover:text-[var(--color-ink)]">
              ATS Checker
            </Link>
            <Link to="/dashboard" className="hover:text-[var(--color-ink)]">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
