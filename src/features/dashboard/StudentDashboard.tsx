import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { useAppStore } from '../../stores/useAppStore';
import { calculateCareerReadiness } from '../../shared/careerEngine';
import { apiRequest } from '../../services/apiClient';
import { SEED_COURSES } from '../../shared/seedCatalog';

export function StudentDashboard() {
  const {
    studentProfile,
    activeRoadmap,
    solvedProblemIds,
    enrolledCourseIds,
    assessmentScores,
    interviewScores,
    resumeScore,
    projects,
    applications,
  } = useAppStore();

  const [orchestrateUrl, setOrchestrateUrl] = useState('');
  const [orchestrateRole, setOrchestrateRole] = useState('Full Stack Developer');
  const [orchestrateLoading, setOrchestrateLoading] = useState(false);
  const [orchestrateResult, setOrchestrateResult] = useState<any>(null);
  const [orchestrateError, setOrchestrateError] = useState<string | null>(null);

  const avgAssessment =
    assessmentScores.length > 0
      ? Math.round(assessmentScores.reduce((s, a) => s + a.score, 0) / assessmentScores.length)
      : 0;
  const avgInterview =
    interviewScores.length > 0
      ? Math.round(interviewScores.reduce((s, a) => s + a.score, 0) / interviewScores.length)
      : 0;

  const readiness = useMemo(
    () =>
      calculateCareerReadiness({
        roadmapCompletionPercent: activeRoadmap.completionPercent,
        dsaSolvedCount: solvedProblemIds.length,
        dsaTargetCount: 15,
        avgAssessmentScore: avgAssessment,
        hasResumeAnalysis: resumeScore !== null,
        resumeScore: resumeScore ?? 0,
        projectCount: projects.length,
        avgInterviewScore: avgInterview,
      }),
    [activeRoadmap.completionPercent, solvedProblemIds.length, avgAssessment, resumeScore, projects.length, avgInterview]
  );

  const runIntegratedWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrchestrateLoading(true);
    setOrchestrateError(null);
    try {
      const res = await apiRequest('/career/orchestrate', {
        method: 'POST',
        body: JSON.stringify({
          jobUrl: orchestrateUrl.trim() || undefined,
          roleTitle: orchestrateRole,
          studentSkills: studentProfile?.skills || [],
          studentProjectsCount: projects.length,
          studentAssessmentAvg: avgAssessment,
        }),
      });
      setOrchestrateResult(res);
    } catch (err) {
      setOrchestrateError(err instanceof Error ? err.message : 'Workflow failed.');
    } finally {
      setOrchestrateLoading(false);
    }
  };

  return (
    <WorkspaceShell
      title={`Welcome, ${studentProfile?.fullName || 'Learner'}`}
      subtitle={`${activeRoadmap.targetRole} track · ${studentProfile?.institution || 'Student Workspace'}`}
    >
      {/* Top KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]">
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Career Readiness</div>
          <div className="font-display text-3xl font-bold mt-1 tabular-nums">{readiness.overallScore}%</div>
          <div className="text-xs text-[#30D6A0] mt-1">Weighted preparation benchmark</div>
        </div>
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]">
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Active Roadmap</div>
          <div className="font-display text-3xl font-bold mt-1 tabular-nums">{activeRoadmap.completionPercent}%</div>
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8] mt-1">{activeRoadmap.targetRole}</div>
        </div>
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]">
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">DSA Problems Solved</div>
          <div className="font-display text-3xl font-bold mt-1 tabular-nums">{solvedProblemIds.length}</div>
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8] mt-1">Across company sheets</div>
        </div>
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]">
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Tracked Applications</div>
          <div className="font-display text-3xl font-bold mt-1 tabular-nums">{applications.length}</div>
          <div className="text-xs text-slate-500 dark:text-[#A6B0C8] mt-1">{enrolledCourseIds.length} enrolled course(s)</div>
        </div>
      </section>

      {/* Career Readiness Breakdown Chart + Integrated Workflow Orchestrator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold">Career Readiness Breakdown</h2>
              <p className="text-xs text-slate-500 dark:text-[#A6B0C8] mt-0.5">{readiness.methodologyNote}</p>
            </div>
            <Link to="/app/readiness" className="text-xs font-semibold text-[#6D4AFF] dark:text-[#32C8F5] whitespace-nowrap">
              Full details →
            </Link>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={readiness.components} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="label" width={155} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#8065FF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Integrated Career Intelligence Pipeline */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#8065FF]" />
            <h2 className="font-display text-lg font-bold">Integrated Career Workflow</h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">
            Submit any job URL or target role to run Job Shield, Job Match, Skill Gap Mapping, and course recommendations together.
          </p>
          <form onSubmit={runIntegratedWorkflow} className="space-y-3">
            <div>
              <label htmlFor="dash-url" className="block text-xs font-medium mb-1">Job posting URL (optional)</label>
              <input
                id="dash-url"
                type="url"
                value={orchestrateUrl}
                onChange={(e) => setOrchestrateUrl(e.target.value)}
                placeholder="https://careers.google.com/..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs"
              />
            </div>
            <div>
              <label htmlFor="dash-role" className="block text-xs font-medium mb-1">Target role</label>
              <input
                id="dash-role"
                required
                value={orchestrateRole}
                onChange={(e) => setOrchestrateRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={orchestrateLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold transition-colors"
            >
              {orchestrateLoading ? 'Running Orchestrator...' : 'Analyze Role & Build Prep Plan'}
            </button>
          </form>

          {orchestrateError && <p className="text-xs text-[#FF647C]">{orchestrateError}</p>}

          {orchestrateResult && (
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#080B18] space-y-2 text-xs">
              {orchestrateResult.workflowHistory?.map((w: any) => (
                <div key={w.step} className="flex items-center justify-between gap-2">
                  <span className="font-medium">{w.step}</span>
                  <span className="font-mono text-[#30D6A0]">{w.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Continue Learning & Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Continue Learning</h2>
            <Link to="/app/courses" className="text-xs font-semibold text-[#6D4AFF] dark:text-[#32C8F5]">
              All courses →
            </Link>
          </div>
          <div className="space-y-3">
            {SEED_COURSES.slice(0, 2).map((c) => (
              <Link
                key={c.id}
                to="/app/courses"
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{c.title}</div>
                  <div className="text-xs text-slate-500 dark:text-[#A6B0C8] mt-0.5">{c.category} · {c.durationHours}h</div>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Daily Recommendations</h2>
          <div className="space-y-2.5 text-xs">
            <Link to="/app/codelab" className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5">
              <span>Practice: Maximum Contiguous Subarray Sum (Medium)</span>
              <span className="font-mono text-[#6D4AFF] dark:text-[#32C8F5]">CodeLab →</span>
            </Link>
            <Link to="/app/assessments" className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5">
              <span>Verify skill: TypeScript & React Diagnostic (15m)</span>
              <span className="font-mono text-[#6D4AFF] dark:text-[#32C8F5]">Start →</span>
            </Link>
            <Link to="/app/job-shield" className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#30D6A0]" />
                Verify an internship link before applying
              </span>
              <span className="font-mono text-[#6D4AFF] dark:text-[#32C8F5]">Verify →</span>
            </Link>
          </div>
        </div>
      </section>
    </WorkspaceShell>
  );
}

export function CareerReadinessPage() {
  const { activeRoadmap, solvedProblemIds, assessmentScores, interviewScores, resumeScore, projects } = useAppStore();
  const avgAssessment = assessmentScores.length ? Math.round(assessmentScores.reduce((s, a) => s + a.score, 0) / assessmentScores.length) : 0;
  const avgInterview = interviewScores.length ? Math.round(interviewScores.reduce((s, a) => s + a.score, 0) / interviewScores.length) : 0;
  const readiness = calculateCareerReadiness({
    roadmapCompletionPercent: activeRoadmap.completionPercent,
    dsaSolvedCount: solvedProblemIds.length,
    dsaTargetCount: 15,
    avgAssessmentScore: avgAssessment,
    hasResumeAnalysis: resumeScore !== null,
    resumeScore: resumeScore ?? 0,
    projectCount: projects.length,
    avgInterviewScore: avgInterview,
  });

  return (
    <WorkspaceShell title="Career Readiness Formula" subtitle="Transparent evidence-based preparation score">
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">Overall Preparation Score</div>
            <div className="font-display text-4xl font-bold tabular-nums mt-1">{readiness.overallScore} / 100</div>
          </div>
          <p className="text-xs text-slate-600 dark:text-[#A6B0C8] max-w-md">{readiness.methodologyNote}</p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-white/10 border-t border-slate-200 dark:border-white/10">
          {readiness.components.map((c) => (
            <div key={c.label} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">{c.label} (Weight: {c.weight}%)</div>
                <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">{c.evidenceNote}</div>
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums">
                {c.score}% · +{c.weightedContribution} pts
              </div>
            </div>
          ))}
        </div>
      </div>
    </WorkspaceShell>
  );
}
