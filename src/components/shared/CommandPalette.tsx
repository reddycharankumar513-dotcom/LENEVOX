import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';

const COMMAND_ITEMS = [
  { label: 'Dashboard Overview', category: 'Dashboard', to: '/app' },
  { label: 'Career Readiness Breakdown', category: 'Dashboard', to: '/app/readiness' },
  { label: 'Personalized Learning Roadmaps', category: 'Learn', to: '/app/roadmaps' },
  { label: 'Learnova Academy Courses', category: 'Learn', to: '/app/courses' },
  { label: 'Certificates & Verification', category: 'Learn', to: '/app/certificates' },
  { label: 'Company-Wise DSA Hub', category: 'Practice', to: '/app/dsa' },
  { label: 'Learnova CodeLab Editor', category: 'Practice', to: '/app/codelab' },
  { label: 'Coding Contests & Leaderboards', category: 'Practice', to: '/app/contests' },
  { label: 'Learnova AI Assistant', category: 'AI Tools', to: '/app/assistant' },
  { label: 'Resume Analyzer & Builder', category: 'AI Tools', to: '/app/resume' },
  { label: 'Skill Assessments', category: 'AI Tools', to: '/app/assessments' },
  { label: 'Skill Gap Intelligence', category: 'AI Tools', to: '/app/skill-gap' },
  { label: 'AI Mock Interviews', category: 'AI Tools', to: '/app/interviews' },
  { label: 'AI Project Mentor', category: 'AI Tools', to: '/app/projects' },
  { label: 'Jobs & Internships Discovery', category: 'Career', to: '/app/jobs' },
  { label: 'Job Shield URL Verifier', category: 'Career', to: '/app/job-shield' },
  { label: 'Job Match Analyzer', category: 'Career', to: '/app/job-match' },
  { label: 'Application Tracker (Kanban)', category: 'Career', to: '/app/applications' },
  { label: 'Public Student Portfolio', category: 'Career', to: '/app/portfolio' },
  { label: 'Subscription & Razorpay Billing', category: 'Account', to: '/app/billing' },
  { label: 'Employer Talent Portal', category: 'Portals', to: '/employer' },
  { label: 'Admin Control Portal', category: 'Portals', to: '/admin' },
];

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  const filtered = COMMAND_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
      className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-20 px-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#10162A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-white/10">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, tool, or portal..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
          {filtered.map((item) => (
            <button
              key={item.to}
              type="button"
              onClick={() => {
                navigate(item.to);
                setCommandPaletteOpen(false);
                setQuery('');
              }}
              className="w-full px-4 py-2.5 flex items-center justify-between text-left text-sm hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
            >
              <span className="font-medium">{item.label}</span>
              <span className="text-xs text-slate-500 dark:text-[#A6B0C8]">{item.category}</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-[#A6B0C8]">
              No matching workspace modules found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
