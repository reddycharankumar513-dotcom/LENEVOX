import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { CheckCircle2, Code2, ExternalLink, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { DSA_COMPANIES, DSA_TOPICS, SEED_CONTESTS, SEED_DSA_PROBLEMS } from '../../shared/seedCatalog';
import { useAppStore } from '../../stores/useAppStore';
import { apiRequest } from '../../services/apiClient';
import type { CodingLanguage } from '../../shared/types';

export function DsaHubPage() {
  const { solvedProblemIds } = useAppStore();
  const [company, setCompany] = useState('All');
  const [topic, setTopic] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'solved' | 'unsolved'>('all');

  const filtered = SEED_DSA_PROBLEMS.filter((p) => {
    if (company !== 'All' && !p.companies.includes(company)) return false;
    if (topic !== 'All' && p.topic !== topic) return false;
    if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
    const isSolved = solvedProblemIds.includes(p.id);
    if (statusFilter === 'solved' && !isSolved) return false;
    if (statusFilter === 'unsolved' && isSolved) return false;
    return true;
  });

  return (
    <WorkspaceShell
      title="Company-Wise & Topic-Wise DSA Hub"
      subtitle={`${solvedProblemIds.length}/${SEED_DSA_PROBLEMS.length} original practice problems solved`}
    >
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="dsa-comp" className="block text-[11px] font-medium mb-1">Company Collection</label>
          <select id="dsa-comp" value={company} onChange={(e) => setCompany(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs">
            <option value="All">All Companies ({DSA_COMPANIES.length})</option>
            {DSA_COMPANIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="dsa-topic" className="block text-[11px] font-medium mb-1">Topic</label>
          <select id="dsa-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs">
            <option value="All">All Topics ({DSA_TOPICS.length})</option>
            {DSA_TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="dsa-diff" className="block text-[11px] font-medium mb-1">Difficulty</label>
          <select id="dsa-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs">
            <option value="All">All</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
        <div>
          <label htmlFor="dsa-status" className="block text-[11px] font-medium mb-1">Status</label>
          <select id="dsa-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs">
            <option value="all">All Problems</option>
            <option value="solved">Solved</option>
            <option value="unsolved">Unsolved</option>
          </select>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">
        Company tags represent general interview preparation relevance rather than verified proprietary company question banks.
      </p>

      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] overflow-hidden divide-y divide-slate-200 dark:divide-white/10">
        {filtered.map((p) => {
          const solved = solvedProblemIds.includes(p.id);
          return (
            <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {solved ? <CheckCircle2 className="w-4 h-4 text-[#30D6A0]" /> : <Code2 className="w-4 h-4 text-slate-400" />}
                  <span className="font-semibold text-sm">{p.title}</span>
                  <span className="font-mono text-xs text-slate-500 dark:text-[#A6B0C8]">· {p.difficulty}</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                  {p.topic} · {p.companies.join(', ')} · {p.sheetTags[0]}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {p.externalPracticeLinks[0] && (
                  <a
                    href={p.externalPracticeLinks[0].url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs"
                  >
                    <span>{p.externalPracticeLinks[0].platform}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <Link
                  to={`/app/codelab?problem=${p.id}`}
                  className="px-4 py-1.5 rounded-lg bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold"
                >
                  Solve in CodeLab
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </WorkspaceShell>
  );
}

// Isolated browser Worker sandbox exclusively for client-side JavaScript quick test verification
function runJavaScriptInBrowserWorker(
  userCode: string,
  testCases: { id: string; input: string; expectedOutput: string }[]
): Promise<{ passedCount: number; totalCount: number; results: { id: string; passed: boolean; actual: string; expected: string }[]; error?: string }> {
  return new Promise((resolve) => {
    const workerSrc = `
      self.onmessage = function(e) {
        const { code, testCases } = e.data;
        try {
          const fn = new Function(code + '; return typeof solve === "function" ? solve : null;')();
          if (!fn) {
            self.postMessage({ error: 'Define a function named solve(...) to execute test cases.' });
            return;
          }
          const results = testCases.map((tc) => {
            const parsed = JSON.parse(tc.input);
            const args = Object.values(parsed);
            const actual = JSON.stringify(fn(...args));
            return {
              id: tc.id,
              passed: actual === tc.expectedOutput,
              actual: String(actual),
              expected: tc.expectedOutput
            };
          });
          self.postMessage({ results });
        } catch (err) {
          self.postMessage({ error: err && err.message ? err.message : String(err) });
        }
      };
    `;
    const blob = new Blob([workerSrc], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ passedCount: 0, totalCount: testCases.length, results: [], error: 'Time Limit Exceeded (2000ms).' });
    }, 2000);

    worker.onmessage = (evt) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      if (evt.data.error) {
        resolve({ passedCount: 0, totalCount: testCases.length, results: [], error: evt.data.error });
      } else {
        const results = evt.data.results as any[];
        resolve({
          passedCount: results.filter((r) => r.passed).length,
          totalCount: results.length,
          results,
        });
      }
    };
    worker.postMessage({ code: userCode, testCases });
  });
}

export function CodeLabPage() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('problem') || SEED_DSA_PROBLEMS[0].id;
  const { markProblemSolved, theme } = useAppStore();

  const [problemId, setProblemId] = useState(initialId);
  const problem = SEED_DSA_PROBLEMS.find((p) => p.id === problemId) || SEED_DSA_PROBLEMS[0];

  const [language, setLanguage] = useState<'javascript' | 'python' | 'cpp' | 'java'>('javascript');
  const [code, setCode] = useState(problem.starterCode.javascript);
  const [leftTab, setLeftTab] = useState<'statement' | 'hints' | 'editorial'>('statement');
  const [running, setRunning] = useState(false);
  const [outputLog, setOutputLog] = useState<string>('Ready. Click Run Tests to evaluate against public test cases.');
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);

  const handleProblemSwitch = (id: string) => {
    const next = SEED_DSA_PROBLEMS.find((p) => p.id === id) || SEED_DSA_PROBLEMS[0];
    setProblemId(next.id);
    setCode(next.starterCode[language]);
    setAiHint(null);
    setOutputLog('Switched problem. Ready to run.');
  };

  const handleLanguageSwitch = (lang: 'javascript' | 'python' | 'cpp' | 'java') => {
    setLanguage(lang);
    setCode(problem.starterCode[lang]);
  };

  const handleExecute = async (mode: 'run' | 'submit') => {
    setRunning(true);
    try {
      // Try isolated server runner (Judge0) first
      const serverRes = await apiRequest<any>('/coding/execute', {
        method: 'POST',
        body: JSON.stringify({
          problemId: problem.id,
          language: language as CodingLanguage,
          code,
          mode,
        }),
      });

      if (serverRes.configured) {
        setOutputLog(
          `[Judge0] Verdict: ${serverRes.verdict} (${serverRes.passedCount}/${serverRes.totalCount} passed) · ${serverRes.runtimeMs}ms\n${serverRes.message}`
        );
        if (serverRes.verdict === 'Accepted') markProblemSolved(problem.id);
      } else if (language === 'javascript') {
        // Fallback to client-side isolated Web Worker strictly for JavaScript practice
        const workerRes = await runJavaScriptInBrowserWorker(code, problem.publicTestCases);
        if (workerRes.error) {
          setOutputLog(`[Browser JS Sandbox] Error: ${workerRes.error}`);
        } else {
          const lines = workerRes.results.map(
            (r) => `Case ${r.id}: ${r.passed ? 'PASS' : 'FAIL'} (output=${r.actual}, expected=${r.expected})`
          );
          setOutputLog(
            `[Browser JS Sandbox · Judge0 Unconfigured]\nPassed ${workerRes.passedCount}/${workerRes.totalCount} public test cases.\n` +
              lines.join('\n')
          );
          if (workerRes.passedCount === workerRes.totalCount) {
            markProblemSolved(problem.id);
          }
        }
      } else {
        setOutputLog(`[Runner Unconfigured] ${serverRes.message}`);
      }
    } catch (err) {
      setOutputLog(err instanceof Error ? err.message : 'Execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const requestCodingMentor = async () => {
    setHintLoading(true);
    try {
      const res = await apiRequest<any>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          feature: 'coding_hints',
          prompt: `Provide a concise complexity review and progressive hint for this ${language} solution to "${problem.title}" without revealing hidden tests.`,
          context: code,
        }),
      });
      setAiHint(res.content);
    } catch (err) {
      setAiHint(err instanceof Error ? err.message : 'AI provider unavailable.');
    } finally {
      setHintLoading(false);
    }
  };

  return (
    <WorkspaceShell title="Learnova CodeLab" subtitle="Isolated coding workspace with Monaco Editor and deterministic test verification">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select problem"
            value={problem.id}
            onChange={(e) => handleProblemSwitch(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs font-medium"
          >
            {SEED_DSA_PROBLEMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.difficulty})
              </option>
            ))}
          </select>

          <select
            aria-label="Select programming language"
            value={language}
            onChange={(e) => handleLanguageSwitch(e.target.value as any)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs font-mono"
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="cpp">C++</option>
            <option value="java">Java</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCode(problem.starterCode[language])}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => handleExecute('run')}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl border border-[#8065FF] text-[#6D4AFF] dark:text-[#F5F7FF] text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Run Tests</span>
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => handleExecute('submit')}
            className="px-4 py-1.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold"
          >
            Submit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Problem Panel */}
        <div className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#080B18]">
            {(['statement', 'hints', 'editorial'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLeftTab(tab)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize ${
                  leftTab === tab ? 'bg-white dark:bg-[#151D35] shadow-sm' : 'text-slate-500'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {leftTab === 'statement' && (
            <div className="space-y-4 text-xs leading-relaxed">
              <div>
                <h2 className="font-display text-lg font-bold">{problem.title}</h2>
                <div className="text-slate-500 dark:text-[#A6B0C8] mt-0.5">
                  {problem.difficulty} · {problem.topic}
                </div>
              </div>
              <p className="text-sm">{problem.statement}</p>
              <div className="space-y-2">
                <div className="font-semibold">Examples</div>
                {problem.examples.map((ex, i) => (
                  <pre key={i} className="p-3 rounded-xl bg-[#F7F9FC] dark:bg-[#080B18] font-mono text-[11px] overflow-x-auto">
                    Input: {ex.input}{'\n'}Output: {ex.output}
                  </pre>
                ))}
              </div>
              <div>
                <div className="font-semibold mb-1">Constraints</div>
                <ul className="space-y-1 font-mono text-[11px] text-slate-600 dark:text-[#A6B0C8]">
                  {problem.constraints.map((c) => <li key={c}>· {c}</li>)}
                </ul>
              </div>
            </div>
          )}

          {leftTab === 'hints' && (
            <div className="space-y-3 text-xs">
              {problem.hints.map((h, i) => (
                <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-white/10">
                  Hint {i + 1}: {h}
                </div>
              ))}
              <button
                type="button"
                onClick={requestCodingMentor}
                disabled={hintLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8065FF] text-white text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{hintLoading ? 'Consulting Mentor...' : 'Ask AI Coding Mentor'}</span>
              </button>
              {aiHint && (
                <div className="p-3 rounded-xl border border-[#32C8F5]/30 bg-[#32C8F5]/10 whitespace-pre-wrap">
                  {aiHint}
                </div>
              )}
            </div>
          )}

          {leftTab === 'editorial' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <p>{problem.editorial}</p>
              <div className="font-mono text-[11px] text-[#30D6A0]">
                Time: {problem.timeComplexity} · Space: {problem.spaceComplexity}
              </div>
            </div>
          )}
        </div>

        {/* Right Monaco Editor & Console Output */}
        <div className="lg:col-span-7 space-y-4">
          <div className="h-[340px] rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-[#1e1e1e]">
            <Editor
              height="100%"
              language={language === 'cpp' ? 'cpp' : language}
              theme={theme === 'dark' ? 'vs-dark' : 'light'}
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: 'JetBrains Mono, monospace',
                scrollBeyondLastLine: false,
              }}
            />
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-2">
            <div className="text-xs font-semibold">Execution Console</div>
            <pre
              data-testid="codelab-console"
              className="p-3 rounded-xl bg-[#080B18] text-[#F5F7FF] font-mono text-xs whitespace-pre-wrap overflow-x-auto min-h-[84px]"
            >
              {outputLog}
            </pre>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}

export function ContestsPage() {
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  return (
    <WorkspaceShell title="Coding Contests & Timed Assessments" subtitle="Server-authoritative rounds evaluated on deterministic test cases">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SEED_CONTESTS.map((c) => {
          const joined = registeredIds.includes(c.id);
          return (
            <div key={c.id} className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#6D4AFF] dark:text-[#32C8F5] font-medium">{c.type} · {c.difficulty}</div>
                  <h2 className="font-display text-lg font-bold mt-0.5">{c.name}</h2>
                </div>
                <Trophy className="w-5 h-5 text-[#F4B860]" />
              </div>
              <div className="text-xs text-slate-600 dark:text-[#A6B0C8] space-y-1 font-mono tabular-nums">
                <div>Duration: {c.durationMinutes} min · {c.problemIds.length} problems</div>
                <div>Scoring: {c.marksPerProblem} pts/problem · {c.penaltyMinutes}m wrong-submission penalty</div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRegisteredIds((prev) => (prev.includes(c.id) ? prev : [...prev, c.id]))}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                    joined ? 'bg-[#30D6A0]/20 text-[#30D6A0]' : 'bg-[#8065FF] text-white hover:bg-[#6D4AFF]'
                  }`}
                >
                  {joined ? 'Registered' : 'Register for Round'}
                </button>
                <Link to={`/app/codelab?problem=${c.problemIds[0]}`} className="text-xs font-semibold text-[#6D4AFF] dark:text-[#32C8F5]">
                  Open First Problem →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </WorkspaceShell>
  );
}
