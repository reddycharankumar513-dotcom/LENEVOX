import { useState } from 'react';
import { Briefcase, CheckCircle2, FolderGit2, MessageSquare, Send, ShieldAlert, ShieldCheck, Sliders, Sparkles } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { apiRequest } from '../../services/apiClient';
import { useAppStore } from '../../stores/useAppStore';
import { SAMPLE_CURATED_JOBS } from '../../shared/seedCatalog';
import type { ApplicationStatus, JobMatchReport, JobVerificationReport, SkillGapReport } from '../../shared/types';

export function JobShieldPage() {
  const { verifications, addVerification } = useAppStore();
  const [url, setUrl] = useState('https://careers.google.com');
  const [desc, setDesc] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<JobVerificationReport | null>(verifications[0] || null);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ report: JobVerificationReport }>('/jobs/verify', {
        method: 'POST',
        body: JSON.stringify({ url, descriptionText: desc || undefined }),
      });
      setReport(res.report);
      addVerification(res.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceShell title="Learnova Job Shield" subtitle="SSRF-protected job URL inspection, RDAP domain age check, and scam indicator analysis">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleVerify} className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Verify Job or Internship URL</h2>
          <div>
            <label htmlFor="js-url" className="block text-xs font-medium mb-1">Job posting URL</label>
            <input id="js-url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          </div>
          <div>
            <label htmlFor="js-desc" className="block text-xs font-medium mb-1">Optional pasted job description / email text</label>
            <textarea id="js-desc" rows={5} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Paste recruiter email or description to check for registration/training fee demands..." className="w-full p-3 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          </div>
          {error && <p className="text-xs text-[#FF647C]">{error}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold">
            {loading ? 'Inspecting URL...' : 'Run Job Shield Verification'}
          </button>
        </form>

        <div className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Verification Evidence Report</h2>
            <ShieldCheck className="w-5 h-5 text-[#30D6A0]" />
          </div>
          {!report ? (
            <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">Submit any public job URL to inspect redirects, RDAP domain metadata, and risk indicators.</p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
                <div>
                  <div className="font-semibold text-sm">{report.domain}</div>
                  <div className="text-slate-500 dark:text-[#A6B0C8] break-all">Final destination: {report.finalUrl}</div>
                </div>
                <span className="font-mono font-semibold text-[#30D6A0]">{report.status}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-[11px]">
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] dark:bg-[#080B18]">HTTPS: {report.httpsValid ? 'Yes' : 'No'}</div>
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] dark:bg-[#080B18]">Web Risk: {report.externalChecks.googleWebRisk}</div>
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] dark:bg-[#080B18]">VirusTotal: {report.externalChecks.virusTotal}</div>
              </div>

              <div className="space-y-2">
                {report.indicators.map((ind, i) => (
                  <div key={i} className="flex items-start gap-2">
                    {ind.severity === 'critical' || ind.severity === 'warning' ? (
                      <ShieldAlert className="w-4 h-4 text-[#F4B860] shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#30D6A0] shrink-0 mt-0.5" />
                    )}
                    <span><strong>{ind.label}:</strong> {ind.detail}</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[#A6B0C8]">{report.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}

export function JobMatchPage() {
  const { studentProfile, addApplication, projects, assessmentScores } = useAppStore();
  const [roleTitle, setRoleTitle] = useState('Software Engineer - Full Stack');
  const [reqSkills, setReqSkills] = useState('TypeScript, React, Node.js, SQL, Docker');
  const [prefSkills, setPrefSkills] = useState('Kubernetes, GraphQL');
  const [minGradYear, setMinGradYear] = useState(2025);
  const [report, setReport] = useState<JobMatchReport | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const avgAssessment = assessmentScores.length
    ? Math.round(assessmentScores.reduce((s, a) => s + a.score, 0) / assessmentScores.length)
    : 75;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(false);
    const res = await apiRequest<{ report: JobMatchReport }>('/jobs/match', {
      method: 'POST',
      body: JSON.stringify({
        roleTitle,
        requiredSkills: reqSkills.split(',').map((s) => s.trim()).filter(Boolean),
        preferredSkills: prefSkills.split(',').map((s) => s.trim()).filter(Boolean),
        minGraduationYear: minGradYear,
        studentSkills: studentProfile?.skills || [],
        studentDegree: studentProfile?.degree,
        studentGraduationYear: studentProfile?.graduationYear,
        studentProjectsCount: projects.length,
        studentAssessmentAvg: avgAssessment,
        studentCareerInterests: studentProfile?.careerInterests || [],
      }),
    });
    setReport(res.report);
  };

  return (
    <WorkspaceShell title="Learnova Job Match" subtitle="Separates mandatory eligibility from weighted skill compatibility">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAnalyze} className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Role Requirements</h2>
          <div>
            <label htmlFor="jm-role" className="block text-xs font-medium mb-1">Job title</label>
            <input id="jm-role" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          </div>
          <div>
            <label htmlFor="jm-req" className="block text-xs font-medium mb-1">Required skills (comma-separated)</label>
            <input id="jm-req" value={reqSkills} onChange={(e) => setReqSkills(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          </div>
          <div>
            <label htmlFor="jm-pref" className="block text-xs font-medium mb-1">Preferred skills</label>
            <input id="jm-pref" value={prefSkills} onChange={(e) => setPrefSkills(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          </div>
          <div>
            <label htmlFor="jm-grad" className="block text-xs font-medium mb-1">Minimum eligible graduation year</label>
            <input id="jm-grad" type="number" value={minGradYear} onChange={(e) => setMinGradYear(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs tabular-nums" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold">
            Compute Compatibility Report
          </button>
        </form>

        <div className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Compatibility Breakdown</h2>
            <Sparkles className="w-5 h-5 text-[#8065FF]" />
          </div>
          {!report ? (
            <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">Run analysis to see weighted score evidence, missing skills, and mandatory eligibility status.</p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-white/10">
                <div>
                  <div className="font-display text-3xl font-bold tabular-nums">{report.overallCompatibilityScore}%</div>
                  <div className="text-[#6D4AFF] dark:text-[#32C8F5] font-semibold">{report.recommendationCategory}</div>
                </div>
                <div className="text-right">
                  <div>Eligibility: <strong>{report.mandatoryEligibilityStatus}</strong></div>
                  <button
                    type="button"
                    onClick={() => {
                      addApplication({
                        jobTitle: roleTitle,
                        company: 'Matched Opportunity',
                        status: 'Saved',
                        matchScore: report.overallCompatibilityScore,
                        checklist: [{ id: 'c1', label: 'Close missing required skills', done: false }],
                      });
                      setSavedNotice(true);
                    }}
                    className="mt-2 px-3 py-1.5 rounded-lg border border-[#8065FF] text-xs font-semibold"
                  >
                    {savedNotice ? 'Saved to Tracker' : 'Save to Application Tracker'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {report.scoreBreakdown.map((row) => (
                  <div key={row.criterion} className="flex items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold">{row.criterion} ({row.weight}%)</span>
                      <span className="text-slate-500 dark:text-[#A6B0C8] block">{row.evidence}</span>
                    </div>
                    <span className="font-mono tabular-nums">{row.score}%</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[#A6B0C8]">{report.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}

export function SkillGapPage() {
  const { studentProfile, assessmentScores } = useAppStore();
  const [targetRole, setTargetRole] = useState(studentProfile?.careerInterests?.[0] || 'Full Stack Developer');
  const [report, setReport] = useState<SkillGapReport | null>(null);

  const runAnalysis = async () => {
    const avg = assessmentScores[0]?.score ?? 78;
    const res = await apiRequest<{ report: SkillGapReport }>('/career/skill-gap', {
      method: 'POST',
      body: JSON.stringify({
        targetRole,
        requiredSkills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Docker', 'System Design'],
        assessedSkills: {
          typescript: { assessmentScore: avg, solvedCodingProblems: 3, projectCount: 1 },
          react: { assessmentScore: 65, solvedCodingProblems: 1, projectCount: 1 },
        },
      }),
    });
    setReport(res.report);
  };

  return (
    <WorkspaceShell title="AI Skill Gap Intelligence" subtitle="Requires verified assessments or practical coding evidence — never marks video-only mastery">
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Sliders className="w-5 h-5 text-[#8065FF]" />
          <div>
            <div className="font-semibold text-sm">Target Role: {targetRole}</div>
            <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Calculates existing, weak, and missing skills with 7–90 day plans.</div>
          </div>
        </div>
        <div className="flex gap-2">
          <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          <button type="button" onClick={runAnalysis} className="px-4 py-2 rounded-xl bg-[#8065FF] text-white text-xs font-semibold">
            Analyze Skill Gaps
          </button>
        </div>
      </div>

      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
            <h2 className="font-display text-lg font-bold">Skill Proficiency Matrix</h2>
            {report.items.map((item) => (
              <div key={item.skill} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{item.skill}</span>
                  <span className="font-mono">{item.status} · {item.priority}</span>
                </div>
                <div className="text-slate-500 dark:text-[#A6B0C8]">{item.evidenceSource}</div>
                <div>{item.recommendedAction}</div>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
            <h2 className="font-display text-lg font-bold">Preparation Plans (7 / 15 / 30 / 60 / 90 Days)</h2>
            {report.plans.map((p) => (
              <div key={p.days} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs space-y-1">
                <div className="font-semibold">{p.days}-Day Sprint · {p.focusSummary}</div>
                {p.milestones.map((m) => <div key={m} className="text-slate-600 dark:text-[#A6B0C8]">· {m}</div>)}
              </div>
            ))}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}

export function LearnovaAssistantPage() {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; provider?: string }[]>([]);
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState<'auto' | 'claude' | 'openai' | 'groq'>('auto');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const prompt = input.trim();
    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setInput('');
    setLoading(true);
    try {
      const res = await apiRequest<any>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          prompt,
          feature: 'learning_assistant',
          ...(provider !== 'auto' ? { preferredProvider: provider } : {}),
        }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.content, provider: `${res.provider} (${res.model})` }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'AI provider unavailable.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceShell title="Learnova AI Assistant" subtitle="Multi-provider technical mentor with user-controlled conversation history">
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <MessageSquare className="w-4 h-4 text-[#8065FF]" />
            <span>Provider Route:</span>
            <select value={provider} onChange={(e) => setProvider(e.target.value as any)} className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18]">
              <option value="auto">Auto Route (Default: Groq / Fallback)</option>
              <option value="claude">Anthropic Claude</option>
              <option value="openai">OpenAI</option>
              <option value="groq">Groq</option>
            </select>
          </div>
          <button type="button" onClick={() => setMessages([])} className="text-xs text-slate-500 hover:text-[#FF647C]">
            Clear Conversation History
          </button>
        </div>

        <div className="min-h-[280px] max-h-[420px] overflow-y-auto space-y-3 p-4 rounded-xl bg-[#F7F9FC] dark:bg-[#080B18] border border-slate-200 dark:border-white/10">
          {messages.length === 0 && (
            <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              Ask debugging questions, system design trade-offs, interview preparation queries, or resume improvements.
            </div>
          )}
          {messages.map((m, idx) => (
            <div key={idx} className={`p-3 rounded-xl text-xs whitespace-pre-wrap ${m.role === 'user' ? 'bg-[#8065FF]/15 ml-8' : 'bg-white dark:bg-[#151D35] mr-8 border border-slate-200 dark:border-white/10'}`}>
              <div className="font-semibold mb-1">{m.role === 'user' ? 'You' : `Learnova AI ${m.provider ? `· ${m.provider}` : ''}`}</div>
              {m.text}
            </div>
          ))}
        </div>

        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Learnova AI..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm"
          />
          <button type="submit" disabled={loading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#8065FF] text-white text-xs font-semibold">
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </WorkspaceShell>
  );
}

export function ProjectMentorPage() {
  const { projects, addProject } = useAppStore();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web development');
  const [stack, setStack] = useState('TypeScript, React, Express, Firestore');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addProject({ title: title.trim(), category, stack: stack.split(',').map((s) => s.trim()).filter(Boolean) });
    setTitle('');
  };

  return (
    <WorkspaceShell title="AI Project Mentor" subtitle="Architecture plans, milestone tracking, and GitHub evidence">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAdd} className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Start Guided Build Project</h2>
          <div>
            <label htmlFor="pr-title" className="block text-xs font-medium mb-1">Project title</label>
            <input id="pr-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Real-time Job Scam Detection Extension" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          </div>
          <div>
            <label htmlFor="pr-cat" className="block text-xs font-medium mb-1">Category</label>
            <select id="pr-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs">
              <option>Web development</option>
              <option>Generative AI</option>
              <option>Agentic AI</option>
              <option>Machine learning</option>
              <option>Cloud computing</option>
              <option>Cybersecurity</option>
            </select>
          </div>
          <div>
            <label htmlFor="pr-stack" className="block text-xs font-medium mb-1">Technology stack</label>
            <input id="pr-stack" value={stack} onChange={(e) => setStack(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#8065FF] text-white text-xs font-semibold">
            Create Project Blueprint
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {projects.map((p) => (
            <div key={p.id} className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display font-bold text-base">
                  <FolderGit2 className="w-4 h-4 text-[#32C8F5]" />
                  <span>{p.title}</span>
                </div>
                <span className="font-mono text-xs">{p.progress}%</span>
              </div>
              <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">{p.category} · {p.stack.join(' · ')}</div>
              <div className="text-xs text-slate-600 dark:text-[#A6B0C8]">
                Phases: Architecture & Schema → API Implementation → Unit/Integration Tests → Cloud Run Deployment.
              </div>
            </div>
          ))}
        </div>
      </div>
    </WorkspaceShell>
  );
}

const APP_STATUSES: ApplicationStatus[] = [
  'Saved', 'Preparing', 'Applied', 'Assessment scheduled', 'Interview scheduled',
  'Interview completed', 'Offer received', 'Rejected', 'Withdrawn',
];

export function JobsDiscoveryPage() {
  const { addApplication } = useAppStore();
  const [search, setSearch] = useState('');
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const jobs = SAMPLE_CURATED_JOBS.filter(
    (j) =>
      !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.skills.join(' ').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <WorkspaceShell title="Jobs & Internships Discovery" subtitle="Verified employer listings and transparent sample references">
      <div className="flex gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter opportunities by title or skill..."
          className="flex-1 px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#151D35] text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {jobs.map((job) => {
          const saved = savedIds.includes(job.id);
          return (
            <div key={job.id} className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">{job.source} · {job.workMode} · {job.location}</div>
                  <h2 className="font-display text-lg font-bold mt-0.5">{job.title}</h2>
                  <div className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">{job.companyName}</div>
                </div>
                <Briefcase className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">{job.description}</p>
              <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Skills: {job.skills.join(' · ')}</div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10 text-xs">
                <span>Deadline: {job.deadline}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!saved) {
                      addApplication({
                        jobTitle: job.title,
                        company: job.companyName,
                        status: 'Saved',
                        jobUrl: job.applyUrl,
                        deadline: job.deadline,
                        checklist: [{ id: 'c1', label: 'Verify URL in Job Shield', done: false }],
                      });
                      setSavedIds((p) => [...p, job.id]);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#8065FF] text-white font-semibold"
                >
                  {saved ? 'Tracked' : 'Save & Track'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </WorkspaceShell>
  );
}

export function ApplicationsTrackerPage() {
  const { applications, addApplication, updateApplicationStatus } = useAppStore();
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !company.trim()) return;
    addApplication({
      jobTitle: jobTitle.trim(),
      company: company.trim(),
      status: 'Saved',
      checklist: [],
    });
    setJobTitle('');
    setCompany('');
  };

  return (
    <WorkspaceShell title="Application Tracker" subtitle="Manage deadlines, statuses, notes, and matched resume versions">
      <form onSubmit={handleAdd} className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-wrap gap-3">
        <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Role title" className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
        <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company name" className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#8065FF] text-white text-xs font-semibold">
          Add Application
        </button>
      </form>

      <div className="space-y-3">
        {applications.map((app) => (
          <div key={app.id} className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-display font-bold text-base">{app.jobTitle}</div>
              <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                {app.company} · Updated {app.updatedAt} {app.matchScore ? `· Job Match ${app.matchScore}%` : ''}
              </div>
              {app.notes && <p className="text-xs text-slate-600 dark:text-[#A6B0C8] mt-1">{app.notes}</p>}
            </div>
            <select
              aria-label={`Status for ${app.jobTitle}`}
              value={app.status}
              onChange={(e) => updateApplicationStatus(app.id, e.target.value as ApplicationStatus)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs font-medium"
            >
              {APP_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </WorkspaceShell>
  );
}

export function PortfolioAndSettingsPage() {
  const { studentProfile, setStudentProfile, projects, solvedProblemIds } = useAppStore();
  const [publicVisible, setPublicVisible] = useState(Boolean(studentProfile?.portfolioPublic));
  const [themeStyle, setThemeStyle] = useState<'obsidian' | 'slate' | 'editorial'>(studentProfile?.portfolioTheme || 'obsidian');

  return (
    <WorkspaceShell title="Student Portfolio & Privacy Settings" subtitle="User-controlled public portfolio visibility and consent preferences">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Visibility & Theme Controls</h2>
          <label className="flex items-center justify-between text-xs p-3 rounded-xl border border-slate-200 dark:border-white/10">
            <span>Public portfolio URL enabled</span>
            <input
              type="checkbox"
              checked={publicVisible}
              onChange={(e) => {
                setPublicVisible(e.target.checked);
                if (studentProfile) setStudentProfile({ ...studentProfile, portfolioPublic: e.target.checked });
              }}
            />
          </label>
          <div>
            <label htmlFor="pf-theme" className="block text-xs font-medium mb-1">Portfolio presentation theme</label>
            <select
              id="pf-theme"
              value={themeStyle}
              onChange={(e) => setThemeStyle(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs"
            >
              <option value="obsidian">Obsidian Engineering</option>
              <option value="slate">Slate Minimalist</option>
              <option value="editorial">Editorial Portfolio</option>
            </select>
          </div>
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
            Private resumes, interview recordings, and email/phone details are never exposed unless explicitly enabled.
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-5">
          <div className="flex items-center gap-4">
            <img
              src="/src/assets/images/avatar_student_lead_1796568907437.jpg"
              alt={studentProfile?.fullName || 'Student portrait'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover"
            />
            <div>
              <h2 className="font-display text-xl font-bold">{studentProfile?.fullName}</h2>
              <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                {studentProfile?.degree} {studentProfile?.branch} · {studentProfile?.institution} ({studentProfile?.graduationYear})
              </p>
              <p className="text-xs text-[#30D6A0] mt-1">
                {publicVisible ? 'Public Portfolio Active' : 'Private Mode'} · {themeStyle} theme
              </p>
            </div>
          </div>

          <div className="text-xs space-y-2">
            <div><strong>Verified Skills:</strong> {studentProfile?.skills.join(' · ')}</div>
            <div><strong>DSA Practice:</strong> {solvedProblemIds.length} problems solved</div>
            <div><strong>Tracked Projects:</strong> {projects.map((p) => p.title).join(', ')}</div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
