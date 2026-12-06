export type UserRole =
  | 'student'
  | 'employer'
  | 'content_manager'
  | 'support_admin'
  | 'finance_admin'
  | 'ai_admin'
  | 'super_admin';

export type ExperienceLevel =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'working_professional';

export type AIProviderId = 'openai' | 'claude' | 'groq';

export interface UserAccount {
  uid: string;
  role: UserRole;
  displayName: string;
  onboardingCompleted: boolean;
  status: 'active' | 'suspended';
  photoUrl?: string;
}

export interface StudentProfile {
  uid: string;
  fullName: string;
  institution?: string;
  degree?: string;
  branch?: string;
  graduationYear: number;
  skills: string[];
  preferredLanguages: string[];
  careerInterests: string[];
  targetCompanies: string[];
  experienceLevel: ExperienceLevel;
  availableHoursPerWeek: number;
  careerGoals?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioPublic?: boolean;
  portfolioTheme?: 'obsidian' | 'slate' | 'editorial';
}

export interface CareerReadinessInput {
  roadmapCompletionPercent: number;
  dsaSolvedCount: number;
  dsaTargetCount: number;
  avgAssessmentScore: number;
  hasResumeAnalysis: boolean;
  resumeScore: number;
  projectCount: number;
  avgInterviewScore: number;
}

export interface CareerReadinessBreakdown {
  overallScore: number;
  components: {
    label: string;
    weight: number;
    score: number;
    weightedContribution: number;
    evidenceNote: string;
  }[];
  methodologyNote: string;
}

export interface RoadmapMilestone {
  id: string;
  phase: 'Prerequisites' | 'Beginner' | 'Intermediate' | 'Advanced' | 'Projects & Interview';
  title: string;
  description: string;
  estimatedHours: number;
  completed: boolean;
  bookmarked: boolean;
  resources: { label: string; url: string; type: 'course' | 'video' | 'docs' | 'practice' }[];
  dependencies: string[];
}

export interface LearningRoadmap {
  id: string;
  ownerId: string;
  targetRole: string;
  status: 'active' | 'paused' | 'completed';
  weeklyHours: number;
  completionPercent: number;
  milestones: RoadmapMilestone[];
}

export interface CourseLesson {
  id: string;
  title: string;
  durationMinutes: number;
  type: 'video' | 'reading' | 'quiz' | 'assignment';
  youtubeId?: string;
  summary: string;
  officialDocsUrl?: string;
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: CourseLesson[];
}

export interface Course {
  id: string;
  title: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  sourceType: 'Learnova Original' | 'Curated Official Resource';
  durationHours: number;
  priceInr: number;
  isFree: boolean;
  thumbnail: string;
  description: string;
  skills: string[];
  modules: CourseModule[];
}

export type CodingLanguage = 'python' | 'javascript' | 'typescript' | 'cpp' | 'java' | 'c' | 'sql' | 'go';

export interface DSATestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
}

export interface DSAProblem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  companies: string[];
  sheetTags: string[];
  statement: string;
  constraints: string[];
  examples: { input: string; output: string; explanation?: string }[];
  hints: string[];
  editorial: string;
  timeComplexity: string;
  spaceComplexity: string;
  starterCode: Record<'python' | 'javascript' | 'cpp' | 'java', string>;
  publicTestCases: DSATestCase[];
  externalPracticeLinks: { platform: string; url: string }[];
  attributionNote: string;
}

export interface CodingContest {
  id: string;
  name: string;
  type: 'Daily Challenge' | 'Weekly Contest' | 'Monthly Contest' | 'Company Assessment';
  durationMinutes: number;
  startTimeIso: string;
  endTimeIso: string;
  difficulty: 'Mixed' | 'Easy-Medium' | 'Medium-Hard';
  problemIds: string[];
  marksPerProblem: number;
  penaltyMinutes: number;
}

export interface ResumeSectionAnalysis {
  section: string;
  present: boolean;
  score: number;
  feedback: string;
}

export interface ResumeAnalysisResult {
  overallScore: number;
  readabilityLevel: string;
  extractedSkills: string[];
  extractedLinks: string[];
  sections: ResumeSectionAnalysis[];
  missingSections: string[];
  keywordMatches: { keyword: string; found: boolean }[];
  improvements: string[];
  methodologyExplanation: string;
}

export interface AssessmentQuestion {
  id: string;
  type: 'mcq' | 'multi' | 'true_false' | 'short_answer';
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prompt: string;
  options?: string[];
  explanation: string;
}

export interface JobVerificationIndicator {
  label: string;
  severity: 'positive' | 'neutral' | 'warning' | 'critical';
  detail: string;
}

export type JobVerificationStatus =
  | 'Official source confirmed'
  | 'Likely legitimate'
  | 'Unverified'
  | 'Suspicious'
  | 'High risk'
  | 'Expired or unavailable';

export interface JobVerificationReport {
  id: string;
  submittedUrl: string;
  finalUrl: string;
  domain: string;
  company: string;
  jobTitle: string;
  status: JobVerificationStatus;
  httpsValid: boolean;
  isShortenedUrl: boolean;
  rdapInfo?: {
    registrar?: string;
    registrationDate?: string;
    domainAgeDays?: number;
  };
  externalChecks: {
    googleWebRisk: 'clean' | 'flagged' | 'unconfigured' | 'error';
    virusTotal: 'clean' | 'flagged' | 'unconfigured' | 'error';
  };
  indicators: JobVerificationIndicator[];
  officialCareersHint?: string;
  recommendedActions: string[];
  verifiedAt: string;
  disclaimer: string;
}

export interface JobMatchWeights {
  requiredSkills: number;
  experienceAndProjects: number;
  education: number;
  preferredSkills: number;
  roleCompetencies: number;
  careerAlignment: number;
}

export interface JobMatchReport {
  overallCompatibilityScore: number;
  resumeMatchScore: number;
  technicalSkillsMatchScore: number;
  mandatoryEligibilityStatus: 'Met' | 'Not Met' | 'Insufficient Information';
  mandatoryEligibilityReasons: string[];
  recommendationCategory:
    | 'Strong match'
    | 'Suitable to apply'
    | 'Apply while improving specific skills'
    | 'Preparation recommended'
    | 'Mandatory eligibility requirement not met'
    | 'Insufficient information';
  matchedSkills: string[];
  missingRequiredSkills: string[];
  missingPreferredSkills: string[];
  scoreBreakdown: {
    criterion: string;
    weight: number;
    score: number;
    evidence: string;
  }[];
  recommendedActions: string[];
  disclaimer: string;
}

export interface SkillGapItem {
  skill: string;
  status: 'existing' | 'weak' | 'missing';
  priority: 'Critical' | 'High priority' | 'Medium priority' | 'Optional';
  evidenceSource: string;
  estimatedHours: number;
  recommendedAction: string;
}

export interface SkillGapReport {
  targetRole: string;
  items: SkillGapItem[];
  plans: {
    days: 7 | 15 | 30 | 60 | 90;
    focusSummary: string;
    milestones: string[];
  }[];
}

export interface InterviewWeights {
  technicalKnowledge: number;
  answerRelevance: number;
  problemSolving: number;
  communicationClarity: number;
  answerStructure: number;
  timeManagement: number;
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  targetAudience: string;
  description: string;
  priceInr: number;
  currency: 'INR';
  billingType: 'free' | 'monthly' | 'yearly' | 'one_time' | 'credits' | 'employer';
  billingInterval: string;
  features: string[];
  limits: {
    aiRequestsPerMonth: number;
    mockInterviewsPerMonth: number;
    codingRunsPerDay: number;
    resumeAnalysesPerMonth: number;
    jobVerificationsPerMonth: number;
  };
  active: boolean;
  visible: boolean;
  displayOrder: number;
}

export type ApplicationStatus =
  | 'Saved'
  | 'Preparing'
  | 'Applied'
  | 'Assessment scheduled'
  | 'Interview scheduled'
  | 'Interview completed'
  | 'Offer received'
  | 'Rejected'
  | 'Withdrawn';

export interface JobApplication {
  id: string;
  ownerId: string;
  jobTitle: string;
  company: string;
  status: ApplicationStatus;
  jobUrl?: string;
  deadline?: string;
  notes?: string;
  matchScore?: number;
  resumeVersion?: string;
  checklist: { id: string; label: string; done: boolean }[];
  updatedAt: string;
}

export interface EmployerProfile {
  uid: string;
  companyName: string;
  website: string;
  corporateEmail: string;
  description: string;
  industry: string;
  companySize: string;
  recruiterName: string;
  verificationStatus: 'pending' | 'approved' | 'rejected';
}

export interface JobListing {
  id: string;
  employerId: string;
  title: string;
  companyName: string;
  jobType: 'full_time' | 'internship' | 'apprenticeship' | 'graduate_program';
  workMode: 'remote' | 'hybrid' | 'onsite';
  location: string;
  skills: string[];
  compensation: string;
  applyUrl: string;
  deadline: string;
  description: string;
  source: string;
  verificationStatus: JobVerificationStatus;
  publishedAt: string;
  lastCheckedAt: string;
  status: 'draft' | 'published' | 'closed';
}
