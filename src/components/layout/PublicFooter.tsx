import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';

export function PublicFooter() {
  const { theme, toggleTheme } = useAppStore();

  return (
    <footer className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#10162A] text-slate-600 dark:text-[#A6B0C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2 md:col-span-1 space-y-3">
          <Link to="/" className="font-display text-lg font-bold text-slate-900 dark:text-[#F5F7FF]">
            Learnova
          </Link>
          <p className="text-xs leading-relaxed">
            Learn. Build. Prove. Get Hired. Unified AI Career Intelligence Platform built for students, graduates, and verified hiring teams.
          </p>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-[#F5F7FF] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          <h3 className="font-semibold text-slate-900 dark:text-[#F5F7FF]">Platform</h3>
          <ul className="space-y-2">
            <li><Link to="/features" className="hover:text-[#8065FF]">Features</Link></li>
            <li><Link to="/learning-paths" className="hover:text-[#8065FF]">Learning Paths</Link></li>
            <li><Link to="/courses" className="hover:text-[#8065FF]">Course Catalog</Link></li>
            <li><Link to="/dsa" className="hover:text-[#8065FF]">DSA Preparation</Link></li>
            <li><Link to="/codelab-info" className="hover:text-[#8065FF]">Coding Platform</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <h3 className="font-semibold text-slate-900 dark:text-[#F5F7FF]">Career AI</h3>
          <ul className="space-y-2">
            <li><Link to="/interviews" className="hover:text-[#8065FF]">AI Mock Interviews</Link></li>
            <li><Link to="/resume" className="hover:text-[#8065FF]">Resume Analyzer</Link></li>
            <li><Link to="/job-shield" className="hover:text-[#8065FF]">Job Shield</Link></li>
            <li><Link to="/job-match" className="hover:text-[#8065FF]">Job Match</Link></li>
            <li><Link to="/employers" className="hover:text-[#8065FF]">Employer Solutions</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <h3 className="font-semibold text-slate-900 dark:text-[#F5F7FF]">Company</h3>
          <ul className="space-y-2">
            <li><Link to="/about" className="hover:text-[#8065FF]">About Learnova</Link></li>
            <li><Link to="/pricing" className="hover:text-[#8065FF]">Pricing</Link></li>
            <li><Link to="/blog" className="hover:text-[#8065FF]">Blog</Link></li>
            <li><Link to="/help" className="hover:text-[#8065FF]">Help Center</Link></li>
            <li><Link to="/faq" className="hover:text-[#8065FF]">FAQ</Link></li>
            <li><Link to="/contact" className="hover:text-[#8065FF]">Contact</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <h3 className="font-semibold text-slate-900 dark:text-[#F5F7FF]">Legal & Trust</h3>
          <ul className="space-y-2">
            <li><Link to="/privacy" className="hover:text-[#8065FF]">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#8065FF]">Terms & Conditions</Link></li>
            <li><Link to="/refund-policy" className="hover:text-[#8065FF]">Refund Policy</Link></li>
            <li><Link to="/cookie-policy" className="hover:text-[#8065FF]">Cookie Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 dark:border-white/10 py-4 px-4 sm:px-6 text-center text-xs text-slate-500 dark:text-[#A6B0C8]">
        Learnova AI Career Intelligence Platform · Proposed domain structure: learnova.in · Built for transparent student career preparation.
      </div>
    </footer>
  );
}
