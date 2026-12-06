import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown, Code2, Compass, FileCheck2, ShieldAlert, ShieldCheck, Sparkles, Target } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { NeuralCareerCore } from '../components/three/NeuralCareerCore';
import { apiRequest } from '../services/apiClient';
import { useAppStore } from '../stores/useAppStore';
import type { JobVerificationReport, SubscriptionPlan } from '../shared/types';
import { DEFAULT_CONFIGURABLE_PLANS, SEED_COURSES } from '../shared/seedCatalog';

const JOURNEY_STEPS = [
  'Learn',
  'Practice',
  'Assess',
  'Improve',
  'Verify',
  'Match',
  'Prepare',
  'Apply',
  'Get Hired',
];

const FAQS = [
  {
    q: 'How does Learnova calculate Career Readiness and Job Match scores?',
    a: 'Career Readiness combines weighted progress across learning roadmaps (25%), DSA & coding practice (25%), verified skill assessments (20%), resume & project evidence (15%), and mock interviews (15%). Neither Career Readiness nor Job Match represents an employment probability or hiring guarantee.',
  },
  {
    q: 'Does Job Shield guarantee that a job posting is authentic?',
    a: 'No. Job Shield surfaces verifiable technical signals including HTTPS posture, redirect destinations, RDAP domain age, threat reputation checks (when configured), and payment/scam indicators. When external evidence is unavailable, it honestly reports an Unverified status.',
  },
  {
    q: 'How is untrusted student code executed safely?',
    a: 'User code is never executed inside the primary Express backend. Multi-language submissions route to an isolated Judge0 execution service with CPU, memory, network, and time limits.',
  },
  {
    q: 'Can subscription pricing and limits be updated without redeploying?',
    a: 'Yes. Every plan, price, billing cadence, and feature limit is managed through the protected Learnova Admin Portal.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { enterDemoWorkspace } = useAppStore();
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_CONFIGURABLE_PLANS);
  const [demoUrl, setDemoUrl] = useState('https://careers.google.com');
  const [shieldLoading, setShieldLoading] = useState(false);
  const [shieldResult, setShieldResult] = useState<JobVerificationReport | null>(null);
  const [shieldError, setShieldError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiRequest<{ plans: SubscriptionPlan[] }>('/plans')
      .then((res) => {
        if (Array.isArray(res.plans) && res.plans.length > 0) setPlans(res.plans);
      })
      .catch(() => {
        // Fallback already populated from defaults
      });
  }, []);

  const handleQuickVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setShieldLoading(true);
    setShieldError(null);
    try {
      const res = await apiRequest<{ report: JobVerificationReport }>('/jobs/verify', {
        method: 'POST',
        body: JSON.stringify({ url: demoUrl }),
      });
      setShieldResult(res.report);
    } catch (err) {
      setShieldError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setShieldLoading(false);
    }
  };

  const handleExploreDemo = () => {
    enterDemoWorkspace('student');
    navigate('/app');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF]">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs sm:text-sm font-medium text-[#6D4AFF] dark:text-[#32C8F5]">
                AI Career Intelligence Platform · Learn. Build. Prove. Get Hired.
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-balance">
                Build verifiable engineering skills and apply with proof.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-[#A6B0C8] leading-relaxed max-w-xl">
                Learnova unifies adaptive learning roadmaps, company DSA sheets, isolated code execution, AI mock interviews, resume diagnostics, Job Shield verification, and Job Match compatibility in one structured workspace.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>Start Free Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleExploreDemo}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#151D35] hover:bg-slate-50 dark:hover:bg-[#1B2542] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>Explore Interactive Preview</span>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap gap-x-4 sm:gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-[#A6B0C8]">
                <span>Firebase Auth & Firestore</span>
                <span className="hidden sm:inline">·</span>
                <span>Multi-Provider AI (Claude · OpenAI · Groq)</span>
                <span className="hidden sm:inline">·</span>
                <span>Isolated Judge0 CodeLab</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-[#0D1226] overflow-hidden">
                <NeuralCareerCore />
              </div>
            </div>
          </div>
        </section>

        {/* Student Career Journey Strip */}
        <section className="border-y border-slate-200 dark:border-white/10 bg-white dark:bg-[#10162A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  01. Nine-Stage Student Career Lifecycle
                </h2>
                <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
                  Every stage connects directly to shared evidence — never isolated checklists.
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                Connected Career Intelligence Workflow
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
              {JOURNEY_STEPS.map((step, i) => (
                <div
                  key={step}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#151D35]"
                >
                  <div className="font-mono text-xs text-[#6D4AFF] dark:text-[#32C8F5] tabular-nums">
                    0{i + 1}
                  </div>
                  <div className="text-sm font-semibold mt-1">{step}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Bento + Live Job Shield Preview */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 space-y-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              02. Career Intelligence & Verification Modules
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-[#A6B0C8] mt-2">
              Designed for Indian engineering students, fresh graduates, and verified hiring teams.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Interactive Job Shield Live Demo */}
            <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">
                    Interactive Preview · Live Backend Endpoint
                  </p>
                  <h3 className="font-display text-xl font-bold mt-1">Learnova Job Shield</h3>
                  <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
                    Inspect job or internship URLs for SSRF-safe redirects, RDAP domain registration age, and payment/scam indicators before applying.
                  </p>
                </div>
                <ShieldCheck className="w-6 h-6 text-[#30D6A0] shrink-0" />
              </div>

              <form onSubmit={handleQuickVerify} className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="landing-job-url" className="sr-only">Job posting URL</label>
                <input
                  id="landing-job-url"
                  type="url"
                  required
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://careers.company.com/role"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm focus:outline-none focus:ring-2 focus:ring-[#8065FF]"
                />
                <button
                  type="submit"
                  disabled={shieldLoading}
                  className="px-5 py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-sm font-semibold disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {shieldLoading ? 'Verifying...' : 'Verify Job URL'}
                </button>
              </form>

              {shieldError && (
                <div className="p-3 rounded-xl border border-[#FF647C]/40 bg-[#FF647C]/10 text-xs text-[#FF647C]">
                  {shieldError}
                </div>
              )}

              {shieldResult && (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#080B18] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{shieldResult.domain}</span>
                    <span className="text-xs font-mono font-semibold text-[#30D6A0]">
                      {shieldResult.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-[#A6B0C8] space-y-1">
                    {shieldResult.indicators.slice(0, 3).map((ind, i) => (
                      <div key={i} className="flex items-start gap-2">
                        {ind.severity === 'critical' || ind.severity === 'warning' ? (
                          <ShieldAlert className="w-3.5 h-3.5 text-[#F4B860] mt-0.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#30D6A0] mt-0.5 shrink-0" />
                        )}
                        <span>{ind.label}: {ind.detail}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-[#A6B0C8]">{shieldResult.disclaimer}</p>
                </div>
              )}
            </div>

            {/* Secondary Capability Stack */}
            <div className="lg:col-span-5 grid grid-cols-1 gap-4">
              <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex gap-4">
                <Compass className="w-6 h-6 text-[#8065FF] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-bold">Adaptive Learning Roadmaps</h3>
                  <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
                    Interactive React Flow dependency graphs tailored to your target role, weekly study hours, and completed milestones.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex gap-4">
                <Code2 className="w-6 h-6 text-[#32C8F5] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-bold">Company DSA Hub & CodeLab</h3>
                  <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
                    Monaco Editor workspace with public/hidden test cases, 30/60/90-day placement sheets, and isolated Judge0 execution.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex gap-4">
                <Target className="w-6 h-6 text-[#30D6A0] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-bold">Job Match & Skill Gap Intelligence</h3>
                  <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
                    Separates mandatory eligibility from weighted skill compatibility and generates 7-to-90-day preparation plans.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Academy Preview */}
        <section className="border-y border-slate-200 dark:border-white/10 bg-white dark:bg-[#10162A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  03. Learnova Academy Tracks
                </h2>
                <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-1">
                  Structured courses paired with quizzes, CodeLab assignments, and verifiable certificates.
                </p>
              </div>
              <Link to="/courses" className="text-sm font-semibold text-[#6D4AFF] dark:text-[#32C8F5] whitespace-nowrap">
                Browse full catalog →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SEED_COURSES.slice(0, 3).map((course) => (
                <article
                  key={course.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#151D35] overflow-hidden flex flex-col"
                >
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-video object-cover bg-[#0D1226]"
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                        {course.category} · {course.level} · {course.durationHours}h
                      </div>
                      <h3 className="font-display text-lg font-bold mt-1.5">{course.title}</h3>
                      <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-2 line-clamp-2">
                        {course.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10 text-xs">
                      <span className="font-mono font-semibold tabular-nums">
                        {course.isFree ? 'Free' : `₹${course.priceInr}`}
                      </span>
                      <span className="text-slate-500 dark:text-[#A6B0C8]">{course.sourceType}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section (Driven by Server Plan Registry) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              04. Configurable Plans & Razorpay Billing
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#A6B0C8] mt-2">
              Sample configurable tiers shown below. Administrators control live pricing, credit caps, and Razorpay test/live activation from the Admin Panel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-col justify-between space-y-6"
              >
                <div className="space-y-3">
                  <p className="text-xs text-[#6D4AFF] dark:text-[#32C8F5] font-medium">{plan.targetAudience}</p>
                  <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-bold tabular-nums">₹{plan.priceInr}</span>
                    <span className="text-xs text-slate-500 dark:text-[#A6B0C8]">{plan.billingInterval}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">{plan.description}</p>
                  <ul className="space-y-2 pt-2 text-xs text-slate-700 dark:text-[#A6B0C8]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#30D6A0] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/app/billing"
                  onClick={() => enterDemoWorkspace('student')}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-white/15 text-center text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
                >
                  {plan.priceInr === 0 ? 'Start Free' : 'Select Plan'}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#10162A]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              05. Frequently Asked Questions
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left font-medium text-sm sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <p className="mt-2.5 text-sm text-slate-600 dark:text-[#A6B0C8] leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="p-8 sm:p-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2 text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">
                <Sparkles className="w-4 h-4" />
                <span>Student, Employer & Admin Portals Ready</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Start your evidence-backed career roadmap today.
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#A6B0C8]">
                Sign in with Google or Email, or explore the full interactive workspace immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="px-6 py-3 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Create Account
              </Link>
              <button
                type="button"
                onClick={handleExploreDemo}
                className="px-5 py-3 rounded-xl border border-slate-300 dark:border-white/15 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                Open Student Demo
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
