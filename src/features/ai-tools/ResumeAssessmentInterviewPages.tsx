import { useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileText, Mic, Printer, ShieldAlert } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { apiRequest } from '../../services/apiClient';
import { useAppStore } from '../../stores/useAppStore';
import type { AssessmentQuestion, ResumeAnalysisResult } from '../../shared/types';

export function ResumePage() {
  const { studentProfile, setResumeScore } = useAppStore();
  const [targetRole, setTargetRole] = useState(studentProfile?.careerInterests?.[0] || 'Full Stack Developer');
  const [consent, setConsent] = useState(true);
  const [resumeText, setResumeText] = useState(
    `${studentProfile?.fullName || 'Aarav Kulkarni'}\nEmail: aarav@example.edu | GitHub: https://github.com/learnova-preview\n\nSummary\nEngineering undergraduate building TypeScript, React, Node.js, and SQL systems.\n\nEducation\nB.Tech Computer Science, ${studentProfile?.institution || 'NIT Surathkal'} (2026)\n\nSkills\nTypeScript, React, Node.js, Python, SQL, Data Structures, Git\n\nProjects\n- Built a rate-limited API gateway in TypeScript and Express, cutting p95 latency by 35%.\n- Created an automated SQL query benchmark runner with 24 integration tests.`
  );
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<ResumeAnalysisResult | null>(null);
  const [aiCritique, setAiCritique] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const cleaned = text.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s{3,}/g, '\n').trim();
    if (cleaned.length >= 20) {
      setResumeText(cleaned.slice(0, 30000));
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        analysis: ResumeAnalysisResult;
        aiCritique: string | null;
        aiNotice?: string;
      }>('/resume/analyze', {
        method: 'POST',
        body: JSON.stringify({ resumeText, targetRole, consentGiven: consent }),
      });
      setAnalysis(res.analysis);
      setAiCritique(res.aiCritique);
      setAiNotice(res.aiNotice || null);
      setResumeScore(res.analysis.overallScore);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceShell title="AI Resume Analyzer & Builder" subtitle="Truthful structure diagnostics, keyword alignment, and printable export">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAnalyze} className="lg:col-span-6 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Resume Editor & Upload</h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="res-role" className="block text-xs font-medium mb-1">Target role</label>
              <input id="res-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs" />
            </div>
            <div>
              <label htmlFor="res-file" className="block text-xs font-medium mb-1">Upload TXT / PDF / DOCX</label>
              <input id="res-file" type="file" accept=".txt,.md,.pdf,.docx" onChange={handleFileUpload} className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#8065FF]/15 file:text-[#6D4AFF] dark:file:text-[#F5F7FF]" />
            </div>
          </div>

          <div>
            <label htmlFor="res-text" className="block text-xs font-medium mb-1">Editable resume content</label>
            <textarea
              id="res-text"
              rows={12}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs font-mono leading-relaxed"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-[#A6B0C8]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>I consent to processing this resume privately for structure & keyword feedback. Learnova never fabricates skills or employment history.</span>
          </label>

          {error && <p className="text-xs text-[#FF647C]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold"
          >
            {loading ? 'Analyzing Resume...' : 'Analyze Resume Structure'}
          </button>
        </form>

        <div className="lg:col-span-6 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Diagnostic Report</h2>
            <FileText className="w-5 h-5 text-[#32C8F5]" />
          </div>

          {!analysis ? (
            <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              Click Analyze Resume Structure to inspect section completeness, readability, detected skills, and truthful improvements.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                <div>
                  <div className="text-slate-500 dark:text-[#A6B0C8]">Structure & Alignment Score</div>
                  <div className="font-display text-3xl font-bold tabular-nums">{analysis.overallScore} / 100</div>
                </div>
                <span className="font-mono">{analysis.readabilityLevel}</span>
              </div>

              <div className="space-y-2">
                {analysis.sections.map((s) => (
                  <div key={s.section} className="flex items-center justify-between gap-3">
                    <span>{s.section}</span>
                    <span className="font-mono tabular-nums">{s.score}/100</span>
                  </div>
                ))}
              </div>

              <div>
                <div className="font-semibold mb-1">Recommended Truthful Improvements</div>
                <ul className="space-y-1 text-slate-600 dark:text-[#A6B0C8]">
                  {analysis.improvements.map((imp) => (
                    <li key={imp}>· {imp}</li>
                  ))}
                </ul>
              </div>

              {aiCritique && (
                <div className="p-3 rounded-xl border border-[#8065FF]/30 bg-[#8065FF]/10 whitespace-pre-wrap">
                  {aiCritique}
                </div>
              )}
              {aiNotice && <div className="text-[11px] text-slate-500 dark:text-[#A6B0C8]">{aiNotice}</div>}
              <p className="text-[11px] text-slate-500 dark:text-[#A6B0C8]">{analysis.methodologyExplanation}</p>
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}

export function AssessmentsPage() {
  const { recordAssessmentScore } = useAppStore();
  const [topic, setTopic] = useState('TypeScript & React');
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const startAssessment = async () => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const res = await apiRequest<{ questions: AssessmentQuestion[] }>('/assessments/start', {
        method: 'POST',
        body: JSON.stringify({ topic }),
      });
      setQuestions(res.questions);
    } finally {
      setLoading(false);
    }
  };

  const submitAssessment = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<any>('/assessments/submit', {
        method: 'POST',
        body: JSON.stringify({ topic, answers }),
      });
      setResult(res);
      recordAssessmentScore(topic, res.scorePercent);
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceShell title="Dynamic Skill Assessments" subtitle="Server-verified answer keys with post-submission explanations">
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[220px]">
          <label htmlFor="asmt-topic" className="block text-xs font-medium mb-1">Assessment Domain</label>
          <select id="asmt-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm">
            <option value="TypeScript & React">TypeScript & React</option>
            <option value="Data Structures & Algorithms">Data Structures & Algorithms</option>
            <option value="AI & Python Engineering">AI & Python Engineering</option>
          </select>
        </div>
        <button
          type="button"
          onClick={startAssessment}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold"
        >
          Start Timed Assessment
        </button>
      </div>

      {questions.length > 0 && (
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div key={q.id} className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
              <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                Question {idx + 1} · {q.topic} · {q.difficulty}
              </div>
              <div className="font-medium text-sm">{q.prompt}</div>
              <div className="space-y-2">
                {q.options?.map((opt, oIdx) => (
                  <label key={opt} className="flex items-center gap-2.5 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === oIdx}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          {!result && (
            <button
              type="button"
              onClick={submitAssessment}
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-[#30D6A0] text-[#080B18] text-xs font-bold"
            >
              Submit & Grade Assessment
            </button>
          )}
        </div>
      )}

      {result && (
        <div className="p-6 rounded-2xl border border-[#30D6A0]/40 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Result: {result.scorePercent}%</h2>
            <span className="font-mono text-xs tabular-nums">{result.correctCount}/{result.totalCount} correct</span>
          </div>
          <div className="space-y-2 text-xs">
            {result.review.map((r: any) => (
              <div key={r.id} className="p-3 rounded-xl border border-slate-200 dark:border-white/10">
                <div className="font-semibold flex items-center gap-2">
                  {r.correct ? <CheckCircle2 className="w-4 h-4 text-[#30D6A0]" /> : <ClipboardCheck className="w-4 h-4 text-[#FF647C]" />}
                  <span>{r.prompt}</span>
                </div>
                <p className="text-slate-600 dark:text-[#A6B0C8] mt-1">{r.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}

export function InterviewsPage() {
  const { recordInterviewScore } = useAppStore();
  const [role, setRole] = useState('Full Stack Developer');
  const [mode, setMode] = useState<'text' | 'voice'>('text');
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(
    'Walk me through how you would design rate limiting and authentication for a multi-tenant REST API.'
  );
  const [answerInput, setAnswerInput] = useState('');
  const [turns, setTurns] = useState<{ question: string; answer: string }[]>([]);
  const [rubric, setRubric] = useState<any>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const startVoiceDictation = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec || !recordingConsent) return;
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.onresult = (evt: any) => {
      const transcript = evt.results?.[0]?.[0]?.transcript || '';
      setAnswerInput((prev) => `${prev} ${transcript}`.trim());
    };
    rec.start();
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim()) return;
    setSubmitting(true);
    const nextTurns = [...turns, { question: currentQuestion, answer: answerInput.trim() }];
    setTurns(nextTurns);
    setAnswerInput('');
    try {
      const res = await apiRequest<any>('/interviews/respond', {
        method: 'POST',
        body: JSON.stringify({ role, mode, turns: nextTurns }),
      });
      setRubric(res.rubric);
      setAiNotice(res.aiNotice || null);
      if (res.nextQuestion) {
        setCurrentQuestion(res.nextQuestion);
      } else {
        setCurrentQuestion('Follow-up: How would you test and monitor this implementation under peak traffic?');
      }
      recordInterviewScore(role, res.rubric.overallScore);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceShell title="AI Mock Interview Studio" subtitle="Text & voice practice grounded strictly in answer evidence (no facial emotion scoring)">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs">
              <option value="Full Stack Developer">Full Stack Developer</option>
              <option value="AI Engineer">AI Engineer</option>
              <option value="Software Engineer">Software Engineer</option>
            </select>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#080B18]">
              <button type="button" onClick={() => setMode('text')} className={`px-3 py-1 rounded-lg text-xs font-medium ${mode === 'text' ? 'bg-white dark:bg-[#151D35]' : ''}`}>Text</button>
              <button type="button" onClick={() => setMode('voice')} className={`px-3 py-1 rounded-lg text-xs font-medium ${mode === 'voice' ? 'bg-white dark:bg-[#151D35]' : ''}`}>Voice</button>
            </div>
          </div>

          {mode === 'voice' && (
            <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-[#A6B0C8] p-3 rounded-xl border border-slate-200 dark:border-white/10">
              <input type="checkbox" checked={recordingConsent} onChange={(e) => setRecordingConsent(e.target.checked)} className="mt-0.5" />
              <span>Explicit Audio Consent: Allow browser microphone speech-to-text capture for this interview session.</span>
            </label>
          )}

          <div className="p-4 rounded-xl bg-[#F7F9FC] dark:bg-[#080B18] border border-slate-200 dark:border-white/10">
            <div className="text-[11px] font-medium text-[#6D4AFF] dark:text-[#32C8F5]">Current Interviewer Prompt</div>
            <p className="text-sm font-medium mt-1">{currentQuestion}</p>
          </div>

          <form onSubmit={handleSubmitAnswer} className="space-y-3">
            <textarea
              rows={5}
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              placeholder="Explain your architecture, trade-offs, complexity, and concrete examples..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              {mode === 'voice' && (
                <button
                  type="button"
                  disabled={!recordingConsent}
                  onClick={startVoiceDictation}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs disabled:opacity-50"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Dictate Answer</span>
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold ml-auto"
              >
                {submitting ? 'Evaluating...' : 'Submit Answer'}
              </button>
            </div>
          </form>

          {aiNotice && (
            <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-[#A6B0C8]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{aiNotice} Rubric evaluation continues deterministically from your transcript.</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Weighted Evaluation Report</h2>
          {!rubric ? (
            <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              Submit an answer to see your weighted breakdown (Technical 30%, Relevance 20%, Problem Solving 20%, Communication 15%, Structure 10%, Time 5%).
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="font-display text-3xl font-bold tabular-nums">{rubric.overallScore} / 100</div>
              <div className="space-y-2">
                {rubric.breakdown.map((b: any) => (
                  <div key={b.label} className="flex items-center justify-between">
                    <span>{b.label} ({b.weight}%)</span>
                    <span className="font-mono tabular-nums">{b.score}%</span>
                  </div>
                ))}
              </div>
              <div>
                <div className="font-semibold mb-1">Observed Strengths</div>
                <ul className="space-y-1 text-slate-600 dark:text-[#A6B0C8]">
                  {rubric.strengths.map((s: string) => <li key={s}>· {s}</li>)}
                </ul>
              </div>
              <div>
                <div className="font-semibold mb-1">Targeted Improvements</div>
                <ul className="space-y-1 text-slate-600 dark:text-[#A6B0C8]">
                  {rubric.weakAreas.map((w: string) => <li key={w}>· {w}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
