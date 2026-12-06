import express from 'express';
import { z } from 'zod';
import { aiEngine, type AIFeatureKey } from '../ai/engine.js';
import { executeWithIsolatedRunner } from '../services/codeRunner.js';
import { verifyJobPostingUrl } from '../services/jobShield.js';
import {
  createRazorpayOrder,
  markWebhookProcessedIfNew,
  planRegistry,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../services/payments.js';
import {
  optionalFirebaseAuth,
  rateLimit,
  requireAdminAuth,
  requireFirebaseAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import {
  analyzeResumeDeterministic,
  calculateCareerReadiness,
  calculateJobMatch,
  calculateSkillGap,
  DEFAULT_INTERVIEW_WEIGHTS,
  DEFAULT_JOB_MATCH_WEIGHTS,
  evaluateInterviewTranscript,
  evaluateObjectiveAssessment,
} from '../../src/shared/careerEngine.js';
import {
  DSA_COMPANIES,
  DSA_TOPICS,
  ROADMAP_TEMPLATES,
  SAMPLE_CURATED_JOBS,
  SEED_CONTESTS,
  SEED_COURSES,
  SEED_DSA_PROBLEMS,
} from '../../src/shared/seedCatalog.js';

export const apiV1Router = express.Router();

// Server-side assessment bank (answer keys stay on backend)
const ASSESSMENT_BANK: Record<
  string,
  { id: string; topic: string; difficulty: 'Easy' | 'Medium' | 'Hard'; prompt: string; options: string[]; correctIndex: number; explanation: string }[]
> = {
  'TypeScript & React': [
    {
      id: 'ts-1',
      topic: 'TypeScript',
      difficulty: 'Medium',
      prompt: 'Which utility type constructs a type with all properties of Type set to optional?',
      options: ['Required<T>', 'Partial<T>', 'Pick<T, K>', 'Record<K, T>'],
      correctIndex: 1,
      explanation: 'Partial<T> marks every property in T as optional.',
    },
    {
      id: 'ts-2',
      topic: 'React',
      difficulty: 'Medium',
      prompt: 'Why should expensive synchronous computations inside a render function be wrapped in useMemo?',
      options: [
        'To trigger automatic server-side caching',
        'To skip re-computing unless listed dependencies change',
        'To mutate props safely across renders',
        'To replace all event handlers',
      ],
      correctIndex: 1,
      explanation: 'useMemo caches the computed value between re-renders until a dependency changes.',
    },
    {
      id: 'ts-3',
      topic: 'Security',
      difficulty: 'Hard',
      prompt: 'Which pattern prevents Cross-Site Scripting when rendering user-supplied strings in React?',
      options: [
        'Using dangerouslySetInnerHTML',
        'Standard JSX text binding {userText}',
        'Setting innerHTML in useEffect',
        'Evaluating strings with Function()',
      ],
      correctIndex: 1,
      explanation: 'React JSX text interpolation escapes text nodes by default.',
    },
  ],
  'Data Structures & Algorithms': [
    {
      id: 'dsa-q1',
      topic: 'Hashing',
      difficulty: 'Easy',
      prompt: 'What is the average-case lookup time complexity of a hash table?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correctIndex: 0,
      explanation: 'With a well-distributed hash function and bounded load factor, lookup is O(1) expected.',
    },
    {
      id: 'dsa-q2',
      topic: 'Binary Search',
      difficulty: 'Medium',
      prompt: 'Which invariant must hold to apply binary search on an index interval [l, r]?',
      options: [
        'Elements must be positive integers',
        'The predicate over the search space must be monotonic',
        'The array length must be a power of 2',
        'No duplicates can exist anywhere',
      ],
      correctIndex: 1,
      explanation: 'Monotonicity ensures one half can be safely discarded at each step.',
    },
    {
      id: 'dsa-q3',
      topic: 'Dynamic Programming',
      difficulty: 'Medium',
      prompt: 'Which two properties characterize problems suitable for dynamic programming?',
      options: [
        'Greedy choice and random sampling',
        'Overlapping subproblems and optimal substructure',
        'Bipartite matching and planarity',
        'Divide without overlapping subproblems',
      ],
      correctIndex: 1,
      explanation: 'DP avoids recomputing overlapping subproblems while composing optimal sub-solutions.',
    },
  ],
  'AI & Python Engineering': [
    {
      id: 'ai-q1',
      topic: 'RAG',
      difficulty: 'Medium',
      prompt: 'Why should external fetched web pages be isolated from system instructions in AI pipelines?',
      options: [
        'To reduce JSON size',
        'To prevent indirect prompt injection from untrusted content',
        'To speed up CSS rendering',
        'To bypass TLS verification',
      ],
      correctIndex: 1,
      explanation: 'Untrusted external text can embed adversarial instructions if concatenated into system prompts.',
    },
    {
      id: 'ai-q2',
      topic: 'Reliability',
      difficulty: 'Medium',
      prompt: 'What is the primary purpose of a circuit breaker around an external LLM provider?',
      options: [
        'To permanently delete user accounts',
        'To stop cascading failures and route to healthy fallback providers',
        'To increase temperature automatically',
        'To bypass token limits',
      ],
      correctIndex: 1,
      explanation: 'Circuit breakers trip after repeated failures so requests fail fast or fall back cleanly.',
    },
  ],
};

apiV1Router.get('/health', (_req, res) => {
  const providers = aiEngine.getProvidersStatus();
  res.json({
    ok: true,
    service: 'Learnova API v1',
    timestamp: new Date().toISOString(),
    integrations: {
      aiProviders: providers.map((p) => ({
        id: p.id,
        name: p.name,
        model: p.model,
        configured: p.configured,
        capabilities: p.capabilities,
      })),
      codeExecution: {
        provider: 'Judge0',
        configured: Boolean(process.env.JUDGE0_API_URL?.trim()),
      },
      payments: {
        provider: 'Razorpay',
        configured: Boolean(process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()),
      },
      jobShield: {
        rdap: true,
        googleWebRisk: Boolean(process.env.GOOGLE_WEB_RISK_API_KEY?.trim()),
        virusTotal: Boolean(process.env.VIRUSTOTAL_API_KEY?.trim()),
      },
    },
  });
});

// Catalog endpoints
apiV1Router.get('/courses', (_req, res) => {
  res.json({ courses: SEED_COURSES });
});

apiV1Router.get('/courses/:id', (req, res) => {
  const course = SEED_COURSES.find((c) => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json({ course });
});

apiV1Router.get('/coding/problems', (req, res) => {
  const company = typeof req.query.company === 'string' ? req.query.company : '';
  const topic = typeof req.query.topic === 'string' ? req.query.topic : '';
  const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : '';

  const filtered = SEED_DSA_PROBLEMS.filter((p) => {
    if (company && !p.companies.includes(company)) return false;
    if (topic && p.topic !== topic) return false;
    if (difficulty && p.difficulty !== difficulty) return false;
    return true;
  });

  res.json({
    companies: DSA_COMPANIES,
    topics: DSA_TOPICS,
    problems: filtered,
  });
});

apiV1Router.get('/coding/problems/:id', (req, res) => {
  const problem = SEED_DSA_PROBLEMS.find((p) => p.id === req.params.id);
  if (!problem) return res.status(404).json({ error: 'Problem not found' });
  res.json({ problem });
});

apiV1Router.get('/contests', (_req, res) => {
  res.json({ contests: SEED_CONTESTS });
});

apiV1Router.get('/jobs', (_req, res) => {
  res.json({ jobs: SAMPLE_CURATED_JOBS });
});

// CodeLab execution (never executes untrusted code on Express host)
const codeRunSchema = z.object({
  problemId: z.string().min(1).max(120),
  language: z.enum(['python', 'javascript', 'typescript', 'cpp', 'java', 'c', 'sql', 'go']),
  code: z.string().min(1).max(50000),
  customInput: z.string().max(5000).optional(),
  mode: z.enum(['run', 'submit']).default('run'),
});

apiV1Router.post('/coding/execute', rateLimit(30), async (req, res) => {
  const parsed = codeRunSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid code submission payload.', details: parsed.error.flatten() });
  }
  const problem = SEED_DSA_PROBLEMS.find((p) => p.id === parsed.data.problemId);
  if (!problem) return res.status(404).json({ error: 'Coding problem not found.' });

  const execution = await executeWithIsolatedRunner({
    language: parsed.data.language,
    code: parsed.data.code,
    testCases: problem.publicTestCases,
    customInput: parsed.data.customInput,
  });
  return res.json(execution);
});

// Roadmaps generator
const roadmapGenSchema = z.object({
  targetRole: z.string().min(2).max(120),
  weeklyHours: z.number().min(1).max(80).default(12),
  experienceLevel: z.string().default('beginner'),
});

apiV1Router.post('/roadmaps/generate', rateLimit(20), async (req, res) => {
  const parsed = roadmapGenSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid roadmap request.', details: parsed.error.flatten() });
  }

  const { targetRole, weeklyHours, experienceLevel } = parsed.data;
  const template =
    ROADMAP_TEMPLATES[targetRole] ||
    ROADMAP_TEMPLATES['Software Engineer'].map((m, idx) => ({
      ...m,
      id: `custom-${idx + 1}`,
      title: idx === 5 ? `${targetRole} Capstone & Interview Prep` : m.title,
    }));

  const aiResult = await aiEngine.complete({
    feature: 'roadmap',
    systemPrompt:
      'You are the Learnova Learning Path Agent. Output concise JSON with key "customNote" (1-2 sentences tailoring study pacing). Never invent external URLs.',
    userPrompt: `Target role: ${targetRole}, Experience: ${experienceLevel}, Weekly hours: ${weeklyHours}.`,
    jsonMode: true,
    maxTokens: 250,
  });

  res.json({
    targetRole,
    weeklyHours,
    milestones: template,
    aiEnhanced: aiResult.ok,
    aiProvider: aiResult.ok ? aiResult.provider : null,
    aiStatusMessage: aiResult.ok ? undefined : aiResult.error,
    source: aiResult.ok ? 'ai+curated-template' : 'curated-template',
  });
});

// Resume Analyzer
const resumeAnalyzeSchema = z.object({
  resumeText: z.string().min(20).max(40000),
  targetRole: z.string().min(2).max(120).default('Software Engineer'),
  consentGiven: z.boolean().refine((v) => v === true, 'Explicit user consent is required before resume analysis.'),
});

apiV1Router.post('/resume/analyze', rateLimit(20), async (req, res) => {
  const parsed = resumeAnalyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid resume analysis request.', details: parsed.error.flatten() });
  }

  const deterministic = analyzeResumeDeterministic(parsed.data.resumeText, parsed.data.targetRole);
  const aiResult = await aiEngine.complete({
    feature: 'resume_analysis',
    systemPrompt:
      'You are the Learnova Resume Analysis Agent. Review the resume against the target role. Provide truthful, actionable improvements without inventing skills or experience.',
    userPrompt: `Target role: ${parsed.data.targetRole}\n\nResume excerpt:\n${parsed.data.resumeText.slice(0, 6000)}`,
    maxTokens: 600,
  });

  res.json({
    analysis: deterministic,
    aiCritique: aiResult.ok ? aiResult.content : null,
    aiConfigured: aiResult.configured,
    aiProvider: aiResult.ok ? aiResult.provider : null,
    aiNotice: aiResult.ok ? undefined : aiResult.error,
  });
});

// Assessments (answer keys remain server-side)
apiV1Router.get('/assessments/topics', (_req, res) => {
  res.json({
    topics: Object.entries(ASSESSMENT_BANK).map(([topic, questions]) => ({
      topic,
      questionCount: questions.length,
    })),
  });
});

apiV1Router.post('/assessments/start', (req, res) => {
  const topic = typeof req.body?.topic === 'string' ? req.body.topic : 'TypeScript & React';
  const bank = ASSESSMENT_BANK[topic] || ASSESSMENT_BANK['TypeScript & React'];
  const sanitized = bank.map(({ correctIndex: _c, explanation: _e, ...rest }) => rest);
  res.json({
    assessmentId: `asmt_${Date.now()}`,
    topic,
    durationMinutes: 15,
    questions: sanitized,
  });
});

const assessmentSubmitSchema = z.object({
  topic: z.string().min(1),
  answers: z.record(z.string(), z.number().int().min(0).max(10)),
});

apiV1Router.post('/assessments/submit', (req, res) => {
  const parsed = assessmentSubmitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid assessment submission.' });
  }
  const bank = ASSESSMENT_BANK[parsed.data.topic] || ASSESSMENT_BANK['TypeScript & React'];
  const result = evaluateObjectiveAssessment(bank, parsed.data.answers);
  const review = bank.map((q) => ({
    id: q.id,
    prompt: q.prompt,
    selectedIndex: parsed.data.answers[q.id] ?? -1,
    correctIndex: q.correctIndex,
    correct: parsed.data.answers[q.id] === q.correctIndex,
    explanation: q.explanation,
  }));
  res.json({ ...result, review });
});

// Job Shield Verification
const jobVerifySchema = z.object({
  url: z.string().min(8).max(1000),
  descriptionText: z.string().max(15000).optional(),
});

apiV1Router.post('/jobs/verify', rateLimit(20), async (req, res) => {
  const parsed = jobVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide a valid http/https job URL.' });
  }
  try {
    const report = await verifyJobPostingUrl(parsed.data.url, parsed.data.descriptionText);
    return res.json({ report });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : 'URL blocked by Job Shield security policy.',
    });
  }
});

// Job Match & Integrated Career Intelligence Orchestrator
const jobMatchSchema = z.object({
  roleTitle: z.string().min(2).max(160),
  requiredSkills: z.array(z.string().max(60)).max(30),
  preferredSkills: z.array(z.string().max(60)).max(30).default([]),
  minGraduationYear: z.number().int().optional(),
  maxGraduationYear: z.number().int().optional(),
  minYearsExperience: z.number().min(0).optional(),
  studentSkills: z.array(z.string().max(60)).max(50),
  studentDegree: z.string().max(120).optional(),
  studentGraduationYear: z.number().int().optional(),
  studentExperienceYears: z.number().min(0).optional(),
  studentProjectsCount: z.number().int().min(0).default(1),
  studentAssessmentAvg: z.number().min(0).max(100).default(0),
  studentCareerInterests: z.array(z.string().max(60)).default([]),
  resumeText: z.string().max(25000).optional(),
});

apiV1Router.post('/jobs/match', rateLimit(30), (req, res) => {
  const parsed = jobMatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid Job Match payload.', details: parsed.error.flatten() });
  }
  const report = calculateJobMatch(parsed.data, DEFAULT_JOB_MATCH_WEIGHTS);
  res.json({ report });
});

apiV1Router.post('/career/skill-gap', (req, res) => {
  const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole : 'Full Stack Developer';
  const requiredSkills = Array.isArray(req.body?.requiredSkills)
    ? req.body.requiredSkills.map(String).slice(0, 20)
    : ['TypeScript', 'React', 'Node.js', 'SQL', 'Data Structures'];
  const assessedSkills = typeof req.body?.assessedSkills === 'object' && req.body.assessedSkills ? req.body.assessedSkills : {};
  const report = calculateSkillGap(targetRole, requiredSkills, assessedSkills);
  res.json({ report });
});

apiV1Router.post('/career/readiness', (req, res) => {
  const breakdown = calculateCareerReadiness({
    roadmapCompletionPercent: Number(req.body?.roadmapCompletionPercent ?? 0),
    dsaSolvedCount: Number(req.body?.dsaSolvedCount ?? 0),
    dsaTargetCount: Number(req.body?.dsaTargetCount ?? 30),
    avgAssessmentScore: Number(req.body?.avgAssessmentScore ?? 0),
    hasResumeAnalysis: Boolean(req.body?.hasResumeAnalysis),
    resumeScore: Number(req.body?.resumeScore ?? 0),
    projectCount: Number(req.body?.projectCount ?? 0),
    avgInterviewScore: Number(req.body?.avgInterviewScore ?? 0),
  });
  res.json({ breakdown });
});

// Integrated Career Intelligence Workflow (Job URL -> Shield -> Match -> Skill Gap -> Prep)
apiV1Router.post('/career/orchestrate', rateLimit(15), async (req, res) => {
  const jobUrl = typeof req.body?.jobUrl === 'string' ? req.body.jobUrl : '';
  const roleTitle = typeof req.body?.roleTitle === 'string' ? req.body.roleTitle : 'Full Stack Developer';
  const requiredSkills = Array.isArray(req.body?.requiredSkills)
    ? req.body.requiredSkills.map(String)
    : ['TypeScript', 'React', 'Node.js', 'SQL', 'Data Structures'];
  const studentSkills = Array.isArray(req.body?.studentSkills) ? req.body.studentSkills.map(String) : [];

  let verification = null;
  let verificationError: string | undefined;
  if (jobUrl) {
    try {
      verification = await verifyJobPostingUrl(jobUrl);
    } catch (err) {
      verificationError = err instanceof Error ? err.message : 'Verification failed';
    }
  }

  const matchReport = calculateJobMatch({
    roleTitle,
    requiredSkills,
    preferredSkills: ['Docker', 'Testing'],
    studentSkills,
    studentProjectsCount: Number(req.body?.studentProjectsCount ?? 1),
    studentAssessmentAvg: Number(req.body?.studentAssessmentAvg ?? 0),
    studentCareerInterests: [roleTitle],
  });

  const skillGap = calculateSkillGap(roleTitle, requiredSkills, {});
  const recommendedCourses = SEED_COURSES.filter((c) =>
    c.skills.some((s) => matchReport.missingRequiredSkills.map((m) => m.toLowerCase()).includes(s.toLowerCase()))
  ).slice(0, 3);
  const recommendedProblems = SEED_DSA_PROBLEMS.slice(0, 3);

  res.json({
    workflowHistory: [
      { step: 'Job Shield Verification', status: verification ? verification.status : verificationError || 'Skipped' },
      { step: 'Job Match Analysis', status: `${matchReport.overallCompatibilityScore}% (${matchReport.recommendationCategory})` },
      { step: 'Skill Gap Mapping', status: `${matchReport.missingRequiredSkills.length} missing required skill(s)` },
      { step: 'Preparation Plan', status: 'Courses & DSA recommendations attached' },
    ],
    verification,
    verificationError,
    matchReport,
    skillGap,
    recommendedCourses,
    recommendedProblems,
  });
});

// AI Mock Interview evaluation & follow-up
apiV1Router.post('/interviews/respond', rateLimit(30), async (req, res) => {
  const role = typeof req.body?.role === 'string' ? req.body.role : 'Software Engineer';
  const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'text';
  const turns = Array.isArray(req.body?.turns) ? req.body.turns : [];

  const feature: AIFeatureKey = mode === 'voice' ? 'voice_interview' : 'text_interview';
  const aiResult = await aiEngine.complete({
    feature,
    systemPrompt: `You are the Learnova Interview Agent interviewing for ${role}. Ask one concise, probing follow-up question grounded in the candidate's last response. Do not infer personality from facial expressions.`,
    userPrompt: JSON.stringify(turns.slice(-4)),
    maxTokens: 300,
  });

  const rubric = evaluateInterviewTranscript(turns, DEFAULT_INTERVIEW_WEIGHTS);
  res.json({
    aiConfigured: aiResult.configured,
    aiProvider: aiResult.ok ? aiResult.provider : null,
    nextQuestion: aiResult.ok ? aiResult.content : null,
    aiNotice: aiResult.ok ? undefined : aiResult.error,
    rubric,
  });
});

// Learnova AI Assistant (JSON + SSE)
const aiChatSchema = z.object({
  prompt: z.string().min(1).max(8000),
  context: z.string().max(4000).optional(),
  feature: z
    .enum([
      'learning_assistant',
      'coding_hints',
      'code_review',
      'answer_explanation',
      'roadmap',
      'resume_analysis',
      'job_analysis',
      'skill_gap',
    ])
    .default('learning_assistant'),
  preferredProvider: z.enum(['openai', 'claude', 'groq']).optional(),
});

apiV1Router.post('/ai/chat', rateLimit(30), async (req, res) => {
  const parsed = aiChatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid AI chat request.' });
  }

  const result = await aiEngine.complete({
    feature: parsed.data.feature,
    preferredProvider: parsed.data.preferredProvider,
    systemPrompt:
      'You are Learnova AI, a technical career & coding mentor. Be concise, accurate, never fabricate citations or external URLs, and never invent user credentials.',
    userPrompt: parsed.data.context
      ? `Context:\n${parsed.data.context}\n\nQuestion:\n${parsed.data.prompt}`
      : parsed.data.prompt,
  });

  if (!result.ok) {
    return res.status(result.configured ? 502 : 503).json({
      ok: false,
      configured: result.configured,
      provider: result.provider,
      error: result.error,
    });
  }

  return res.json(result);
});

// Plans & Razorpay Payments
apiV1Router.get('/plans', (_req, res) => {
  res.json({ plans: planRegistry.listPlans(false) });
});

apiV1Router.post('/payments/create-order', optionalFirebaseAuth, rateLimit(15), async (req: AuthenticatedRequest, res) => {
  const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
  if (!planId) return res.status(400).json({ error: 'planId is required.' });
  const uid = req.user?.uid || 'guest_preview';
  try {
    const order = await createRazorpayOrder(planId, uid);
    return res.json(order);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create order.' });
  }
});

apiV1Router.post('/payments/verify', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) {
    return res.status(503).json({ verified: false, error: 'RAZORPAY_KEY_SECRET is not configured on the server.' });
  }
  const verified = verifyRazorpayPaymentSignature(
    String(razorpay_order_id || ''),
    String(razorpay_payment_id || ''),
    String(razorpay_signature || ''),
    secret
  );
  if (!verified) {
    return res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
  }
  return res.json({ verified: true, orderId: razorpay_order_id, paymentId: razorpay_payment_id });
});

apiV1Router.post('/payments/webhook', (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  const signature = req.header('x-razorpay-signature') || '';
  const rawBody = (req as any).rawBody as Buffer | undefined;

  if (!webhookSecret) {
    return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET not configured.' });
  }
  if (!rawBody || !verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }
  const eventId = req.header('x-razorpay-event-id') || `evt_${Date.now()}`;
  if (!markWebhookProcessedIfNew(eventId)) {
    return res.json({ status: 'duplicate_ignored', eventId });
  }
  return res.json({ status: 'processed', eventId });
});

// Protected Admin endpoints (require verified Firebase Admin ID token)
apiV1Router.get('/admin/ai-status', requireFirebaseAuth, requireAdminAuth, (_req, res) => {
  res.json({
    providers: aiEngine.getProvidersStatus(),
    routing: aiEngine.getRoutingConfig(),
    usage: aiEngine.getUsageSummary(),
  });
});

apiV1Router.post('/admin/ai-routing', requireFirebaseAuth, requireAdminAuth, (req, res) => {
  const { feature, primary, fallbacks } = req.body || {};
  if (!feature || !primary || !Array.isArray(fallbacks)) {
    return res.status(400).json({ error: 'Invalid routing update.' });
  }
  aiEngine.updateRouting(feature, primary, fallbacks);
  res.json({ ok: true, routing: aiEngine.getRoutingConfig() });
});

apiV1Router.post('/admin/plans', requireFirebaseAuth, requireAdminAuth, (req, res) => {
  const plan = req.body?.plan;
  if (!plan?.id || !plan?.name || typeof plan?.priceInr !== 'number') {
    return res.status(400).json({ error: 'Invalid plan configuration.' });
  }
  const saved = planRegistry.upsertPlan(plan);
  res.json({ ok: true, plan: saved, plans: planRegistry.listPlans(true) });
});
