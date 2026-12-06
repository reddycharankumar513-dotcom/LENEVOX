import { Link } from 'react-router-dom';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { DEFAULT_CONFIGURABLE_PLANS, DSA_COMPANIES, DSA_TOPICS, SEED_COURSES, SEED_DSA_PROBLEMS } from '../shared/seedCatalog';
import { useAppStore } from '../stores/useAppStore';

interface PublicInfoPageProps {
  title: string;
  subtitle: string;
  category: string;
  sections: { heading: string; body: string }[];
  ctaLabel?: string;
  ctaTo?: string;
}

export function PublicInfoPage({ title, subtitle, category, sections, ctaLabel = 'Open Workspace', ctaTo = '/auth' }: PublicInfoPageProps) {
  const { enterDemoWorkspace } = useAppStore();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF]">
      <PublicHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <div className="space-y-3 border-b border-slate-200 dark:border-white/10 pb-8">
          <p className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">{category}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">{title}</h1>
          <p className="text-base text-slate-600 dark:text-[#A6B0C8] max-w-3xl">{subtitle}</p>
          <div className="pt-3 flex flex-wrap gap-3">
            <Link
              to={ctaTo}
              className="px-5 py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-sm font-semibold transition-colors"
            >
              {ctaLabel}
            </Link>
            <Link
              to="/app"
              onClick={() => enterDemoWorkspace('student')}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
            >
              Launch Interactive Preview
            </Link>
          </div>
        </div>

        <div className="space-y-8">
          {sections.map((sec, i) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="font-display text-xl font-bold">
                0{i + 1}. {sec.heading}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-[#A6B0C8] leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function PublicCoursesPage() {
  const { enterDemoWorkspace } = useAppStore();
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF]">
      <PublicHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <p className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">Learnova Academy</p>
          <h1 className="font-display text-3xl font-bold mt-1">Course & Video Learning Catalog</h1>
          <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
            Official Learnova tracks and curated external documentation resources. Certificates apply exclusively to eligible Learnova-owned courses.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SEED_COURSES.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] overflow-hidden flex flex-col">
              <img src={c.thumbnail} alt={c.title} referrerPolicy="no-referrer" className="w-full aspect-video object-cover" />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">{c.category} · {c.level} · {c.durationHours}h</div>
                  <h2 className="font-display text-lg font-bold mt-1">{c.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-2">{c.description}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10">
                  <span className="font-mono text-sm font-semibold">{c.isFree ? 'Free' : `₹${c.priceInr}`}</span>
                  <Link
                    to="/app/courses"
                    onClick={() => enterDemoWorkspace('student')}
                    className="text-xs font-semibold text-[#6D4AFF] dark:text-[#32C8F5]"
                  >
                    Open in Academy →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function PublicDsaPage() {
  const { enterDemoWorkspace } = useAppStore();
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF]">
      <PublicHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <p className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">DSA Hub</p>
          <h1 className="font-display text-3xl font-bold mt-1">Company-Wise & Topic-Wise DSA Preparation</h1>
          <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
            Original practice problems organized for general preparation across 26+ engineering employers and 23 core algorithmic topics.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
            <h2 className="font-display text-lg font-bold">Target Company Collections</h2>
            <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">
              {DSA_COMPANIES.join(' · ')}
            </p>
          </div>
          <div className="lg:col-span-2 p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
            <h2 className="font-display text-lg font-bold">Core DSA Topics</h2>
            <p className="text-xs text-slate-600 dark:text-[#A6B0C8] leading-relaxed">
              {DSA_TOPICS.join(' · ')}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Sample Original Practice Set</h2>
            <Link to="/app/codelab" onClick={() => enterDemoWorkspace('student')} className="text-xs font-semibold text-[#6D4AFF] dark:text-[#32C8F5]">
              Launch CodeLab →
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {SEED_DSA_PROBLEMS.map((p) => (
              <div key={p.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div>
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">{p.topic} · {p.companies.join(', ')}</div>
                </div>
                <span className="font-mono text-xs">{p.difficulty}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function PublicPricingPage() {
  const { enterDemoWorkspace } = useAppStore();
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF]">
      <PublicHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <p className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">Configurable Pricing</p>
          <h1 className="font-display text-3xl font-bold mt-1">Plans for Students & Verified Employers</h1>
          <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
            Admin-managed tiers with transparent AI, interview, coding, and Job Shield limits. Powered by Razorpay server-verified checkout.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {DEFAULT_CONFIGURABLE_PLANS.map((plan) => (
            <div key={plan.id} className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <p className="text-xs text-[#6D4AFF] dark:text-[#32C8F5]">{plan.targetAudience}</p>
                <h2 className="font-display text-xl font-bold">{plan.name}</h2>
                <div className="font-display text-3xl font-bold tabular-nums">₹{plan.priceInr} <span className="text-xs font-normal text-slate-500">{plan.billingInterval}</span></div>
                <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">{plan.description}</p>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-[#A6B0C8] pt-2">
                  {plan.features.map((f) => <li key={f}>· {f}</li>)}
                </ul>
              </div>
              <Link
                to="/app/billing"
                onClick={() => enterDemoWorkspace('student')}
                className="py-2.5 px-4 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-center text-xs font-semibold transition-colors"
              >
                Continue to Billing
              </Link>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
