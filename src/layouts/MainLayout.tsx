import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

interface NavItem {
  path: string;
  label: string;
}

interface MainLayoutProps {
  children: ReactNode;
  navItems?: NavItem[];
  homePath?: string;
  accountEntryPath?: string;
}

export default function MainLayout({ children, navItems = [], homePath = '/', accountEntryPath }: MainLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const showTopNav = navItems.length > 1;
  const handleGoHome = () => navigate(homePath);
  const handleOpenAccount = () => { if (accountEntryPath) navigate(accountEntryPath); };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur transition-colors" style={{ backgroundColor: 'var(--page-theme-color-header, transparent)', boxShadow: 'inset 0 -1px 0 0 var(--page-theme-color-border, transparent)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <button type="button" onClick={handleGoHome} className="flex items-center gap-3 rounded-lg px-1 py-1 transition-colors hover:bg-black/5 dark:hover:bg-white/5">
              <span className="h-2 w-2 rounded-full transition-colors" style={{ backgroundColor: "var(--page-theme-color, #6366f1)", boxShadow: "0 0 12px var(--page-theme-color-glow, rgba(99,102,241,0.55))" }} />
              <span className="text-sm font-medium text-slate-100">
                AI漫剧
              </span>
            </button>
            <nav className={showTopNav ? "flex items-center gap-1" : "hidden"}>
              {showTopNav ? navItems.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`
                    px-3 py-1.5 rounded-lg text-sm transition-colors
                    ${location.pathname === item.path
                      ? 'bg-indigo-500/10 text-indigo-400'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                    }
                  `}
                  style={location.pathname === item.path ? {
                    backgroundColor: 'var(--page-theme-color-soft, transparent)',
                    color: 'var(--page-theme-color, inherit)',
                  } : undefined}
                >
                  {item.label}
                </Link>
              )) : null}
            </nav>
            {!showTopNav ? <div className="flex-1" /> : null}
            {accountEntryPath ? (
              <button
                type="button"
                onClick={handleOpenAccount}
                aria-label="打开个人中心"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-500 shadow-sm transition-colors hover:text-slate-900 hover:shadow md:h-10 md:w-10 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:text-white"
                style={{
                  backgroundColor: 'var(--page-theme-color-soft, rgba(99,102,241,0.1))',
                  color: 'var(--page-theme-color, currentColor)',
                  boxShadow: '0 0 0 1px var(--page-theme-color-border, transparent)',
                }}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 19a3 3 0 0 0-6 0" />
                  <circle cx="12" cy="10" r="3" />
                  <path d="M5 19a7 7 0 0 1 14 0" />
                </svg>
              </button>
            ) : <div />}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t border-slate-800 py-4">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-slate-500">
          © 2026 AI漫剧制作平台
        </div>
      </footer>
    </div>
  );
}
