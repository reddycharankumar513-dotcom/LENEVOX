import { Link, useLocation } from 'react-router-dom';

const NAV_LINKS = [
  { to: '/features', label: 'Features' },
  { to: '/learning-paths', label: 'Learning Paths' },
  { to: '/courses', label: 'Courses' },
  { to: '/job-shield', label: 'Job Shield' },
  { to: '/pricing', label: 'Pricing' },
];

export function PublicHeader() {
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/10 bg-[#F7F9FC]/95 dark:bg-[#080B18]/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-[#F5F7FF] whitespace-nowrap shrink-0"
        >
          Learnova
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:text-[#6D4AFF] dark:hover:text-[#32C8F5] ${
                  active
                    ? 'text-[#6D4AFF] dark:text-[#32C8F5]'
                    : 'text-slate-600 dark:text-[#A6B0C8]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <Link
            to="/auth"
            className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#8065FF] text-white hover:bg-[#6D4AFF] transition-colors whitespace-nowrap shrink-0"
          >
            Launch Workspace
          </Link>
        </div>
      </div>
    </header>
  );
}
