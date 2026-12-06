import type { CodingLanguage, DSATestCase } from '../../src/shared/types.js';

const JUDGE0_LANGUAGE_IDS: Record<CodingLanguage, number> = {
  c: 50,
  cpp: 54,
  java: 62,
  javascript: 63,
  python: 71,
  typescript: 74,
  sql: 82,
  go: 60,
};

export interface ExecutionResult {
  configured: boolean;
  verdict: 'Accepted' | 'Wrong Answer' | 'Runtime Error' | 'Compilation Error' | 'Time Limit Exceeded' | 'Runner Unconfigured';
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  memoryKb: number;
  results: {
    testCaseId: string;
    passed: boolean;
    actualOutput: string;
    expectedOutput: string;
    stderr?: string;
  }[];
  message: string;
}

export async function executeWithIsolatedRunner(params: {
  language: CodingLanguage;
  code: string;
  testCases: DSATestCase[];
  customInput?: string;
}): Promise<ExecutionResult> {
  const judgeUrl = process.env.JUDGE0_API_URL?.trim();
  const judgeKey = process.env.JUDGE0_API_KEY?.trim();

  if (!judgeUrl) {
    return {
      configured: false,
      verdict: 'Runner Unconfigured',
      passedCount: 0,
      totalCount: params.testCases.length,
      runtimeMs: 0,
      memoryKb: 0,
      results: [],
      message:
        'Isolated code execution backend (JUDGE0_API_URL) is not configured. Never executing untrusted code on the primary API server. Configure JUDGE0_API_URL in server secrets for multi-language compilation.',
    };
  }

  const languageId = JUDGE0_LANGUAGE_IDS[params.language];
  const cases = params.customInput
    ? [{ id: 'custom', input: params.customInput, expectedOutput: '', isHidden: false }]
    : params.testCases;

  const caseResults: ExecutionResult['results'] = [];
  let maxTimeMs = 0;
  let maxMemoryKb = 0;

  for (const tc of cases) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (judgeKey) headers['X-Auth-Token'] = judgeKey;

      const res = await fetch(`${judgeUrl.replace(/\/$/, '')}/submissions?base64_encoded=false&wait=true`, {
        method: 'POST',
        signal: controller.signal,
        headers,
        body: JSON.stringify({
          source_code: params.code,
          language_id: languageId,
          stdin: tc.input,
          cpu_time_limit: 2,
          memory_limit: 128000,
        }),
      });

      if (!res.ok) {
        return {
          configured: true,
          verdict: 'Runtime Error',
          passedCount: 0,
          totalCount: cases.length,
          runtimeMs: 0,
          memoryKb: 0,
          results: [],
          message: `Isolated execution runner returned HTTP ${res.status}.`,
        };
      }

      const data = (await res.json()) as any;
      const stdout = String(data.stdout || '').trim();
      const stderr = String(data.stderr || data.compile_output || '').trim();
      const statusId = data.status?.id;
      maxTimeMs = Math.max(maxTimeMs, Math.round(Number(data.time || 0) * 1000));
      maxMemoryKb = Math.max(maxMemoryKb, Number(data.memory || 0));

      if (statusId === 6) {
        return {
          configured: true,
          verdict: 'Compilation Error',
          passedCount: 0,
          totalCount: cases.length,
          runtimeMs: maxTimeMs,
          memoryKb: maxMemoryKb,
          results: [{ testCaseId: tc.id, passed: false, actualOutput: '', expectedOutput: tc.expectedOutput, stderr }],
          message: stderr || 'Compilation error.',
        };
      }

      if (statusId === 5) {
        return {
          configured: true,
          verdict: 'Time Limit Exceeded',
          passedCount: 0,
          totalCount: cases.length,
          runtimeMs: maxTimeMs,
          memoryKb: maxMemoryKb,
          results: [{ testCaseId: tc.id, passed: false, actualOutput: stdout, expectedOutput: tc.expectedOutput, stderr: 'Time Limit Exceeded' }],
          message: 'Time limit exceeded.',
        };
      }

      const passed = params.customInput ? !stderr : stdout === tc.expectedOutput.trim();
      caseResults.push({
        testCaseId: tc.id,
        passed,
        actualOutput: stdout,
        expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
        stderr: stderr || undefined,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  const passedCount = caseResults.filter((r) => r.passed).length;
  const verdict = passedCount === caseResults.length ? 'Accepted' : 'Wrong Answer';

  return {
    configured: true,
    verdict,
    passedCount,
    totalCount: caseResults.length,
    runtimeMs: maxTimeMs,
    memoryKb: maxMemoryKb,
    results: caseResults,
    message: verdict === 'Accepted' ? 'All test cases passed.' : `${passedCount}/${caseResults.length} test cases passed.`,
  };
}
