import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { BrowserRouter, Link, Route, Routes, useSearchParams } from 'react-router-dom';
import { CommandPalette } from './components/shared/CommandPalette';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { auth, db, testFirestoreConnection } from './services/firebase';
import { useAppStore } from './stores/useAppStore';
import type { StudentProfile, UserAccount } from './shared/types';

import { LandingPage } from './pages/LandingPage';
import {
  PublicCoursesPage,
  PublicDsaPage,
  PublicInfoPage,
  PublicPricingPage,
} from './pages/PublicDirectoryPages';
import { AuthPage, StudentOnboardingPage } from './pages/AuthAndOnboarding';
import { CareerReadinessPage, StudentDashboard } from './features/dashboard/StudentDashboard';
import { RoadmapsPage } from './features/roadmaps/RoadmapsPage';
import { CertificatesPage, CoursesPage } from './features/courses/CoursesAndCertificatesPage';
import { CodeLabPage, ContestsPage, DsaHubPage } from './features/coding/DsaCodeLabAndContests';
import { AssessmentsPage, InterviewsPage, ResumePage } from './features/ai-tools/ResumeAssessmentInterviewPages';
import {
  ApplicationsTrackerPage,
  JobMatchPage,
  JobsDiscoveryPage,
  JobShieldPage,
  LearnovaAssistantPage,
  PortfolioAndSettingsPage,
  ProjectMentorPage,
  SkillGapPage,
} from './features/career/JobIntelligenceAndAssistantPages';
import { BillingPage } from './features/payments/BillingPage';
import { EmployerPortalPage } from './features/employers/EmployerPortalPage';
import { AdminPortalPage } from './features/admin/AdminPortalPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

function BootstrapManager() {
  const [searchParams] = useSearchParams();
  const { setAuthReady, setUserAccount, setStudentProfile, enterDemoWorkspace, theme } = useAppStore();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    if (searchParams.get('autostart') === '1') {
      enterDemoWorkspace('student');
    }
  }, [searchParams, enterDemoWorkspace]);

  useEffect(() => {
    testFirestoreConnection().catch(() => {});

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userSnap.exists()) {
            setUserAccount(userSnap.data() as UserAccount);
          } else {
            setUserAccount({
              uid: firebaseUser.uid,
              role: 'student',
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Learner',
              onboardingCompleted: false,
              status: 'active',
            });
          }

          const profileSnap = await getDoc(doc(db, 'studentProfiles', firebaseUser.uid));
          if (profileSnap.exists()) {
            setStudentProfile(profileSnap.data() as StudentProfile);
          }
        } catch {
          // Offline or restricted read fallback handled cleanly
        }
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [setAuthReady, setUserAccount, setStudentProfile]);

  return null;
}

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF] p-6 text-center space-y-4">
      <div className="font-mono text-xs text-[#6D4AFF] dark:text-[#32C8F5]">404</div>
      <h1 className="font-display text-3xl font-bold">Page not found</h1>
      <p className="text-sm text-slate-600 dark:text-[#A6B0C8] max-w-md">
        The requested Learnova route does not exist. Return to the home page or jump directly into the student workspace.
      </p>
      <div className="flex gap-3">
        <Link to="/" className="px-4 py-2 rounded-xl bg-[#8065FF] text-white text-xs font-semibold">
          Back to Home
        </Link>
        <Link
          to="/app?autostart=1"
          className="px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold"
        >
          Open Workspace
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <BootstrapManager />
          <CommandPalette />
          <Routes>
            {/* Public Marketing & Knowledge Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/about"
              element={
                <PublicInfoPage
                  category="About Learnova"
                  title="Closing the gap between learning syntax and getting hired."
                  subtitle="Learnova is built around one connected journey: Learn, Practice, Assess, Improve, Verify, Match, Prepare, Apply, and Get Hired."
                  sections={[
                    {
                      heading: 'Evidence-First Readiness',
                      body: 'Instead of opaque vanity percentages, Learnova calculates your Career Readiness Index with documented weights across roadmap progress, solved DSA problems, assessment scores, resume quality, projects, and mock interviews.',
                    },
                    {
                      heading: 'Protection Against Job Scams',
                      body: 'Learnova Job Shield runs SSRF-safe domain and RDAP verification before you spend hours applying or sharing personal details.',
                    },
                    {
                      heading: 'Multi-Provider AI Architecture',
                      body: 'Every AI request routes across OpenAI, Anthropic Claude, and Groq with circuit breakers, bounded timeouts, and zero fabricated responses when provider credentials are absent.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/features"
              element={
                <PublicInfoPage
                  category="Platform Features"
                  title="Nine integrated career systems in a single workspace."
                  subtitle="Everything required to move from foundational concepts to verified engineering applications."
                  sections={[
                    {
                      heading: 'Interactive Roadmaps & Academy',
                      body: 'Visual React Flow skill graphs paired with curated documentation and structured video modules.',
                    },
                    {
                      heading: 'CodeLab & Company DSA Hub',
                      body: 'Monaco editor IDE with isolated Judge0 runner support and company/topic interview sheets.',
                    },
                    {
                      heading: 'Job Shield, Job Match & AI Interviews',
                      body: 'Verify job URLs, score eligibility against role descriptions, map 7-to-90-day skill gap sprints, and rehearse text or voice interviews.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/learning-paths"
              element={
                <PublicInfoPage
                  category="Learning Paths"
                  title="Dependency-aware engineering roadmaps."
                  subtitle="Select your target career role and weekly study budget to build a concrete milestone graph."
                  ctaLabel="Open Roadmaps"
                  ctaTo="/app/roadmaps?autostart=1"
                  sections={[
                    {
                      heading: 'Role Templates & Custom Roles',
                      body: 'Includes 18 core career tracks from Software Engineer and Full Stack Developer to Agentic AI Engineer, Cloud Engineer, and Cybersecurity Engineer.',
                    },
                    {
                      heading: 'Visual Prerequisite Graph',
                      body: 'Interactive React Flow nodes reveal which fundamentals unlock advanced topics and track completion in real time.',
                    },
                  ]}
                />
              }
            />
            <Route path="/courses" element={<PublicCoursesPage />} />
            <Route path="/dsa" element={<PublicDsaPage />} />
            <Route
              path="/codelab-info"
              element={
                <PublicInfoPage
                  category="Coding Platform"
                  title="Learnova CodeLab IDE"
                  subtitle="Practice multi-language algorithms with Monaco Editor, isolated Judge0 test-case execution, and zero host-server execution risks."
                  ctaLabel="Open CodeLab"
                  ctaTo="/app/codelab?autostart=1"
                  sections={[
                    {
                      heading: 'Security-First Code Execution',
                      body: 'User code never executes on the Express application server. Multi-language runs dispatch to an isolated Judge0 sandbox when configured, with an isolated Web Worker runner for quick JavaScript dry-runs.',
                    },
                    {
                      heading: 'AI Hints Without Spoilers',
                      body: 'Request step-by-step guidance, complexity audits, or edge-case checks connected directly to your active problem.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/interviews"
              element={
                <PublicInfoPage
                  category="AI Mock Interviews"
                  title="Realistic Technical & Behavioral Practice"
                  subtitle="Rehearse coding, system design, and STAR behavioral interviews across text and Web Speech voice sessions."
                  ctaLabel="Start Interview Practice"
                  ctaTo="/app/interviews?autostart=1"
                  sections={[
                    {
                      heading: 'Explainable 6-Dimension Rubric',
                      body: 'Evaluates technical knowledge, relevance, problem solving, communication clarity, answer structure, and pacing—without pseudoscientific emotion scoring.',
                    },
                    {
                      heading: 'Adaptive Follow-Up Questions',
                      body: 'Prompts probe edge cases, trade-offs, and concrete evidence from your projects.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/resume"
              element={
                <PublicInfoPage
                  category="Resume Intelligence"
                  title="Truthful ATS & Recruiter Resume Review"
                  subtitle="Audit section completeness, keyword alignment, readability, and bullet impact without inventing experience."
                  ctaLabel="Analyze Resume"
                  ctaTo="/app/resume?autostart=1"
                  sections={[
                    {
                      heading: 'Explicit User Consent',
                      body: 'Resumes are analyzed only after you explicitly confirm consent and paste or upload your text.',
                    },
                    {
                      heading: 'Deterministic + AI Critique',
                      body: 'Instant deterministic keyword and structure scoring works offline, enriched by multi-provider AI bullet feedback when configured.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/job-shield"
              element={
                <PublicInfoPage
                  category="Job Shield"
                  title="Fake Job & Domain Scam Detector"
                  subtitle="Inspect redirects, TLS certificates, RDAP domain age, and phishing indicators before applying."
                  ctaLabel="Verify a Job URL"
                  ctaTo="/app/job-shield?autostart=1"
                  sections={[
                    {
                      heading: 'SSRF-Hardened Server Inspection',
                      body: 'Blocks internal network IP ranges, localhost, link-local metadata endpoints, and unsafe protocols before fetching.',
                    },
                    {
                      heading: 'Transparent Risk Classification',
                      body: 'Classifies listings into Official source confirmed, Likely legitimate, Unverified, Suspicious, High risk, or Expired/unavailable with concrete evidence.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/job-match"
              element={
                <PublicInfoPage
                  category="Job Match & Skill Gap"
                  title="Transparent Compatibility Scoring Before You Apply"
                  subtitle="Compare your verified skills, graduation eligibility, and projects against any role description."
                  ctaLabel="Run Job Match"
                  ctaTo="/app/job-match?autostart=1"
                  sections={[
                    {
                      heading: 'Hard Eligibility Checks',
                      body: 'Flags mandatory graduation year or minimum experience cutoffs clearly before computing weighted skill compatibility.',
                    },
                    {
                      heading: '7 to 90 Day Sprint Plans',
                      body: 'Missing required skills immediately generate structured catch-up plans linked to Learnova courses and CodeLab sheets.',
                    },
                  ]}
                />
              }
            />
            <Route path="/pricing" element={<PublicPricingPage />} />
            <Route
              path="/employers"
              element={
                <PublicInfoPage
                  category="For Employers"
                  title="Hire Readiness-Verified Talent Without Auto-Rejection Black Boxes"
                  subtitle="Publish verified engineering openings, customize role assessments, and review candidates with transparent readiness evidence."
                  ctaLabel="Open Employer Portal"
                  ctaTo="/employer?autostart=1"
                  sections={[
                    {
                      heading: 'Mandatory Employer Verification',
                      body: 'Every hiring organization undergoes corporate domain and admin review before roles can be published to students.',
                    },
                    {
                      heading: 'Human-Reviewed Pipelines',
                      body: 'Learnova never auto-rejects applicants using AI scores; hiring decisions remain strictly in recruiter hands.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/contact"
              element={
                <PublicInfoPage
                  category="Contact Learnova"
                  title="Support, Partnerships & University Outreach"
                  subtitle="Reach our team for campus programs, employer verification, or technical assistance."
                  sections={[
                    {
                      heading: 'Support & Verification Desk',
                      body: 'For employer verification inquiries, certificate validation checks, or account security issues, use the help channels inside your authenticated workspace.',
                    },
                    {
                      heading: 'Platform Administration',
                      body: 'Security disclosures and compliance inquiries are logged and reviewed under Learnova security guidelines.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/help"
              element={
                <PublicInfoPage
                  category="Help Center"
                  title="Guides for Students, Employers & Administrators"
                  subtitle="Step-by-step documentation on using every tool safely and accurately."
                  sections={[
                    {
                      heading: 'Getting Started',
                      body: 'Sign in with Google or Email, complete your target role onboarding, and follow your active roadmap milestones.',
                    },
                    {
                      heading: 'Configuring External Services',
                      body: 'Administrators can view integration status for OpenAI, Anthropic, Groq, Judge0, Razorpay, and Threat Intelligence inside the Admin Portal.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/faq"
              element={
                <PublicInfoPage
                  category="Frequently Asked Questions"
                  title="Answers About Learnova Readiness, Certificates & Payments"
                  subtitle="Clear, honest explanations of how Learnova scores and verifies career progress."
                  sections={[
                    {
                      heading: 'How is the Career Readiness Score computed?',
                      body: 'Weighted formula: 20% Roadmap + 25% DSA Solved + 20% Assessments + 15% Resume + 10% Projects + 10% Mock Interviews.',
                    },
                    {
                      heading: 'Are course certificates valid for external third-party videos?',
                      body: 'No. Certificates are issued exclusively for eligible Learnova-owned courses and completed assessments, verifiable by unique Certificate ID.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/blog"
              element={
                <PublicInfoPage
                  category="Career Engineering Blog"
                  title="Engineering Preparation, Systems Thinking & Safe Job Hunting"
                  subtitle="Practical guides for navigating technical hiring without gimmicks."
                  sections={[
                    {
                      heading: 'Why Authentic Evidence Beats Keyword Stuffing',
                      body: 'Demonstrating tested repositories, complexity trade-offs, and verified domain projects consistently outperforms generic templates.',
                    },
                    {
                      heading: 'Spotting Fraudulent Internship & Recruitment Links',
                      body: 'Always inspect RDAP domain registration age, TLS issuer, and official company career portals before paying fees or sharing IDs.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/privacy"
              element={
                <PublicInfoPage
                  category="Legal · Privacy Policy"
                  title="Privacy Policy & User Data Isolation"
                  subtitle="Your contact details, resumes, and assessment records are strictly isolated per user."
                  sections={[
                    {
                      heading: 'Strict Ownership & Subcollection Isolation',
                      body: 'Private contact info lives in /users/{uid}/private, protected by Firestore rules. Public portfolios appear only when explicitly enabled by you.',
                    },
                    {
                      heading: 'Resume Consent',
                      body: 'Resume text is processed only after explicit user consent and never shared across student accounts.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/terms"
              element={
                <PublicInfoPage
                  category="Legal · Terms of Service"
                  title="Terms of Service"
                  subtitle="Honest usage terms for learners, employers, and platform administrators."
                  sections={[
                    {
                      heading: 'Acceptable Use of CodeLab & Job Shield',
                      body: 'Users may not attempt sandbox escapes, automated credential stuffing, or SSRF probing against internal infrastructure.',
                    },
                    {
                      heading: 'Verification Disclaimers',
                      body: 'Job Shield surfaces risk signals and domain metadata to inform your judgment; always confirm offers through official company channels.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/refund-policy"
              element={
                <PublicInfoPage
                  category="Legal · Refund Policy"
                  title="Subscription & Payment Refund Policy"
                  subtitle="Transparent Razorpay billing terms and cancellation procedures."
                  sections={[
                    {
                      heading: 'Server-Verified Billing',
                      body: 'All paid upgrades are processed through Razorpay Orders with HMAC signature verification and audit logging.',
                    },
                    {
                      heading: 'Eligibility Window',
                      body: 'Duplicate charges or unfulfilled paid entitlements are eligible for review and refund through platform support.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/cookie-policy"
              element={
                <PublicInfoPage
                  category="Legal · Cookie Policy"
                  title="Cookie & Local Session Storage Policy"
                  subtitle="Essential authentication and preference storage only."
                  sections={[
                    {
                      heading: 'Essential Session State',
                      body: 'Firebase Auth tokens and UI theme preferences remain strictly functional without invasive cross-site ad trackers.',
                    },
                  ]}
                />
              }
            />

            {/* Auth & Onboarding */}
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/onboarding" element={<StudentOnboardingPage />} />

            {/* Student Workspace Routes */}
            <Route path="/app" element={<StudentDashboard />} />
            <Route path="/app/readiness" element={<CareerReadinessPage />} />
            <Route path="/app/roadmaps" element={<RoadmapsPage />} />
            <Route path="/app/courses" element={<CoursesPage />} />
            <Route path="/app/certificates" element={<CertificatesPage />} />
            <Route path="/app/dsa" element={<DsaHubPage />} />
            <Route path="/app/codelab" element={<CodeLabPage />} />
            <Route path="/app/contests" element={<ContestsPage />} />
            <Route path="/app/assistant" element={<LearnovaAssistantPage />} />
            <Route path="/app/resume" element={<ResumePage />} />
            <Route path="/app/assessments" element={<AssessmentsPage />} />
            <Route path="/app/skill-gap" element={<SkillGapPage />} />
            <Route path="/app/interviews" element={<InterviewsPage />} />
            <Route path="/app/projects" element={<ProjectMentorPage />} />
            <Route path="/app/jobs" element={<JobsDiscoveryPage />} />
            <Route path="/app/job-shield" element={<JobShieldPage />} />
            <Route path="/app/job-match" element={<JobMatchPage />} />
            <Route path="/app/applications" element={<ApplicationsTrackerPage />} />
            <Route path="/app/portfolio" element={<PortfolioAndSettingsPage />} />
            <Route path="/app/settings" element={<PortfolioAndSettingsPage />} />
            <Route path="/app/billing" element={<BillingPage />} />

            {/* Employer & Admin Portals */}
            <Route path="/employer" element={<EmployerPortalPage />} />
            <Route path="/admin" element={<AdminPortalPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
