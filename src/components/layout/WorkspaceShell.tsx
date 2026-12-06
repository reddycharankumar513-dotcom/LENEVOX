import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  Code2,
  Compass,
  CreditCard,
  FileText,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Target,
  Terminal,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { logoutUser } from '../../services/firebase';

const SIDEBAR_GROUPS = [
  {
    title: 'Dashboard',
    items: [
      { label: 'Overview', to: '/app', icon: LayoutDashboard },
      { label: 'Career readiness', to: '/app/readiness', icon: Target },
    ],
  },
  {
    title: 'Learn',
    items: [
      { label: 'Learning paths', to: '/app/roadmaps', icon: Compass },
      { label: 'Courses & video', to: '/app/courses', icon: BookOpen },
      { label: 'Certificates', to: '/app/certificates', icon: Award },
    ],
  },
  {
    title: 'Practice',
    items: [
      { label: 'Company DSA hub', to: '/app/dsa', icon: Code2 },
      { label: 'Coding playground', to: '/app/codelab', icon: Terminal },
      { label: 'Coding contests', to: '/app/contests', icon: Trophy },
    ],
  },
  {
    title: 'AI Tools',
    items: [
      { label: 'Learnova AI', to: '/app/assistant', icon: MessageSquare },
      { label: 'Resume analyzer', to: '/app/resume', icon: FileText },
      { label: 'Skill assessments', to: '/app/assessments', icon: ClipboardCheck },
      { label: 'Skill gap analyzer', to: '/app/skill-gap', icon: Sliders },
      { label: 'Mock interviews', to: '/app/interviews', icon: Mic },
      { label: 'Project mentor', to: '/app/projects', icon: FolderGit2 },
    ],
  },
  {
    title: 'Career',
    items: [
      { label: 'Jobs & internships', to: '/app/jobs', icon: Briefcase },
      { label: 'Job Shield', to: '/app/job-shield', icon: ShieldCheck },
      { label: 'Job Match', to: '/app/job-match', icon: Sparkles },
      { label: 'Application tracker', to: '/app/applications', icon: ClipboardCheck },
      { label: 'Student portfolio', to: '/app/portfolio', icon: User },
    ],
  },
  {
    title: 'Account & Portals',
    items: [
      { label: 'Billing & plans', to: '/app/billing', icon: CreditCard },
      { label: 'Settings', to: '/app/settings', icon: Settings },
      { label: 'Employer portal', to: '/employer', icon: Building2 },
      { label: 'Admin portal', to: '/admin', icon: Shield },
    ],
  },
];

export function WorkspaceShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    toggleTheme,
    setCommandPaletteOpen,
    notifications,
    markAllNotificationsRead,
    userAccount,
    demoMode,
    exitDemoWorkspace,
  } = useAppStore();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSignOut = async () => {
    await logoutUser().catch(() => {});
    exitDemoWorkspace();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-white/10 shrink-0">
        <Link to="/" className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
          Learnova
        </Link>
        {demoMode && (
          <span className="text-[11px] font-medium text-[#6D4AFF] dark:text-[#32C8F5]">Preview</span>
        )}
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 text-[11px] font-semibold text-slate-500 dark:text-[#A6B0C8]">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#8065FF]/15 text-[#6D4AFF] dark:text-[#F5F7FF] border border-[#8065FF]/30'
                      : 'text-slate-600 dark:text-[#A6B0C8] hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-[#F5F7FF]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-[#A6B0C8] hover:bg-slate-100 dark:hover:bg-white/5"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-white/10 bg-white dark:bg-[#10162A] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-white dark:bg-[#10162A] h-full border-r border-slate-200 dark:border-white/10">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="flex-1 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-white/10 bg-[#F7F9FC]/95 dark:bg-[#080B18]/95 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-white/10"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold truncate">{title}</h1>
              {subtitle && (
                <p className="text-xs text-slate-500 dark:text-[#A6B0C8] truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] text-xs text-slate-500 dark:text-[#A6B0C8] hover:text-slate-900 dark:hover:text-[#F5F7FF]"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
              <kbd className="font-mono text-[10px] opacity-70">⌘K</kbd>
            </button>

            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] hover:bg-slate-50 dark:hover:bg-white/5"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              aria-label="Notifications"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1 rounded bg-[#8065FF] text-white text-[10px] font-mono">
                  {unreadCount}
                </span>
              )}
            </button>

            <Link
              to="/app/portfolio"
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] text-xs font-medium"
            >
              <span className="truncate max-w-[120px]">{userAccount?.displayName || 'Workspace'}</span>
            </Link>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#10162A] shadow-xl p-4 space-y-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">Notifications</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-[#8065FF] hover:underline"
                    >
                      Mark all read
                    </button>
                    <button
                      type="button"
                      aria-label="Close notifications"
                      onClick={() => setNotifOpen(false)}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-2.5 rounded-xl border border-slate-100 dark:border-white/10 text-xs">
                      <div className="font-semibold">{n.title}</div>
                      <div className="text-slate-500 dark:text-[#A6B0C8] mt-0.5">{n.detail}</div>
                      <div className="text-[10px] text-slate-400 mt-1">{n.time}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}
