import type {
  CareerReadinessBreakdown,
  CareerReadinessInput,
  InterviewWeights,
  JobMatchReport,
  JobMatchWeights,
  ResumeAnalysisResult,
  SkillGapItem,
  SkillGapReport,
} from './types';

export const DEFAULT_JOB_MATCH_WEIGHTS: JobMatchWeights = {
  requiredSkills: 35,
  experienceAndProjects: 20,
  education: 15,
  preferredSkills: 10,
  roleCompetencies: 10,
  careerAlignment: 10,
};

export const DEFAULT_INTERVIEW_WEIGHTS: InterviewWeights = {
  technicalKnowledge: 30,
  answerRelevance: 20,
  problemSolving: 20,
  communicationClarity: 15,
  answerStructure: 10,
  timeManagement: 5,
};

export function calculateCareerReadiness(input: CareerReadinessInput): CareerReadinessBreakdown {
  const roadmapScore = Math.max(0, Math.min(100, input.roadmapCompletionPercent));
  const dsaRatio = input.dsaTargetCount > 0 ? Math.min(1, input.dsaSolvedCount / input.dsaTargetCount) : 0;
  const dsaScore = Math.round(dsaRatio * 100);
  const assessmentScore = Math.max(0, Math.min(100, input.avgAssessmentScore));
  const resumeProjectScore = Math.min(
    100,
    Math.round((input.hasResumeAnalysis ? input.resumeScore * 0.65 : 0) + Math.min(35, input.projectCount * 12))
  );
  const interviewScore = Math.max(0, Math.min(100, input.avgInterviewScore));

  const components = [
    {
      label: 'Learning Path Progress',
      weight: 25,
      score: Math.round(roadmapScore),
      weightedContribution: Number(((roadmapScore * 25) / 100).toFixed(1)),
      evidenceNote: `${Math.round(roadmapScore)}% of active roadmap milestones completed.`,
    },
    {
      label: 'DSA & Coding Practice',
      weight: 25,
      score: dsaScore,
      weightedContribution: Number(((dsaScore * 25) / 100).toFixed(1)),
      evidenceNote: `${input.dsaSolvedCount} of ${input.dsaTargetCount} target problems solved with passing tests.`,
    },
    {
      label: 'Verified Skill Assessments',
      weight: 20,
      score: Math.round(assessmentScore),
      weightedContribution: Number(((assessmentScore * 20) / 100).toFixed(1)),
      evidenceNote:
        assessmentScore > 0
          ? `Average objective & rubric assessment score: ${Math.round(assessmentScore)}%.`
          : 'Complete at least one skill assessment to establish verified proficiency.',
    },
    {
      label: 'Resume & Applied Projects',
      weight: 15,
      score: resumeProjectScore,
      weightedContribution: Number(((resumeProjectScore * 15) / 100).toFixed(1)),
      evidenceNote: `${input.projectCount} tracked project(s)${input.hasResumeAnalysis ? ` and resume score ${Math.round(input.resumeScore)}/100` : ''}.`,
    },
    {
      label: 'AI Mock Interview Readiness',
      weight: 15,
      score: Math.round(interviewScore),
      weightedContribution: Number(((interviewScore * 15) / 100).toFixed(1)),
      evidenceNote:
        interviewScore > 0
          ? `Average weighted mock interview rubric score: ${Math.round(interviewScore)}%.`
          : 'Complete a mock interview session to measure communication and technical depth.',
    },
  ];

  const overallScore = Math.round(components.reduce((sum, c) => sum + c.weightedContribution, 0));

  return {
    overallScore,
    components,
    methodologyNote:
      'Career readiness measures preparation completeness across learning, coding, assessments, projects, and interviews. It is a self-improvement benchmark, not a probability of employment.',
  };
}

export interface JobMatchInput {
  requiredSkills: string[];
  preferredSkills: string[];
  minGraduationYear?: number;
  maxGraduationYear?: number;
  requiredDegreeKeywords?: string[];
  minYearsExperience?: number;
  roleTitle: string;
  studentSkills: string[];
  studentDegree?: string;
  studentGraduationYear?: number;
  studentExperienceYears?: number;
  studentProjectsCount: number;
  studentAssessmentAvg: number;
  studentCareerInterests: string[];
  resumeText?: string;
}

export function calculateJobMatch(
  input: JobMatchInput,
  weights: JobMatchWeights = DEFAULT_JOB_MATCH_WEIGHTS
): JobMatchReport {
  const norm = (s: string) => s.trim().toLowerCase();
  const studentSkillSet = new Set(input.studentSkills.map(norm));
  const resumeLower = (input.resumeText || '').toLowerCase();

  const hasSkill = (skill: string) => {
    const key = norm(skill);
    if (studentSkillSet.has(key)) return true;
    if (resumeLower && resumeLower.includes(key)) return true;
    return false;
  };

  const matchedSkills = input.requiredSkills.filter(hasSkill);
  const missingRequiredSkills = input.requiredSkills.filter((s) => !hasSkill(s));
  const missingPreferredSkills = input.preferredSkills.filter((s) => !hasSkill(s));
  const matchedPreferredCount = input.preferredSkills.length - missingPreferredSkills.length;

  // Mandatory eligibility check separated from compatibility score
  const mandatoryReasons: string[] = [];
  let mandatoryStatus: 'Met' | 'Not Met' | 'Insufficient Information' = 'Met';

  if (input.minGraduationYear || input.maxGraduationYear) {
    if (!input.studentGraduationYear) {
      mandatoryStatus = 'Insufficient Information';
      mandatoryReasons.push('Graduation year not provided in student profile.');
    } else {
      if (input.minGraduationYear && input.studentGraduationYear < input.minGraduationYear) {
        mandatoryStatus = 'Not Met';
        mandatoryReasons.push(
          `Requires graduation year >= ${input.minGraduationYear} (profile shows ${input.studentGraduationYear}).`
        );
      }
      if (input.maxGraduationYear && input.studentGraduationYear > input.maxGraduationYear) {
        mandatoryStatus = 'Not Met';
        mandatoryReasons.push(
          `Requires graduation year <= ${input.maxGraduationYear} (profile shows ${input.studentGraduationYear}).`
        );
      }
    }
  }

  if (input.minYearsExperience && input.minYearsExperience > 0) {
    if (input.studentExperienceYears === undefined) {
      if (mandatoryStatus === 'Met') mandatoryStatus = 'Insufficient Information';
      mandatoryReasons.push(`Requires ${input.minYearsExperience}+ years of experience; experience not specified.`);
    } else if (input.studentExperienceYears < input.minYearsExperience) {
      mandatoryStatus = 'Not Met';
      mandatoryReasons.push(
        `Requires ${input.minYearsExperience}+ years of experience (profile shows ${input.studentExperienceYears}).`
      );
    }
  }

  if (mandatoryReasons.length === 0) {
    mandatoryReasons.push('Provided graduation year and experience align with stated role eligibility.');
  }

  const reqScore =
    input.requiredSkills.length > 0
      ? Math.round((matchedSkills.length / input.requiredSkills.length) * 100)
      : 50;
  const prefScore =
    input.preferredSkills.length > 0
      ? Math.round((matchedPreferredCount / input.preferredSkills.length) * 100)
      : 70;
  const expProjScore = Math.min(
    100,
    Math.round((input.studentProjectsCount * 25) + ((input.studentExperienceYears ?? 0) * 25))
  );
  const eduScore = input.studentDegree ? 90 : 50;
  const compScore = input.studentAssessmentAvg > 0 ? Math.round(input.studentAssessmentAvg) : 45;
  const interestHit = input.studentCareerInterests.some((interest) =>
    input.roleTitle.toLowerCase().includes(interest.toLowerCase()) ||
    interest.toLowerCase().includes(input.roleTitle.toLowerCase().split(' ')[0] || '')
  );
  const alignScore = interestHit ? 90 : 60;

  const totalWeight =
    weights.requiredSkills +
    weights.experienceAndProjects +
    weights.education +
    weights.preferredSkills +
    weights.roleCompetencies +
    weights.careerAlignment;

  const weighted = (score: number, w: number) => (score * w) / (totalWeight || 100);
  const overall = Math.round(
    weighted(reqScore, weights.requiredSkills) +
      weighted(expProjScore, weights.experienceAndProjects) +
      weighted(eduScore, weights.education) +
      weighted(prefScore, weights.preferredSkills) +
      weighted(compScore, weights.roleCompetencies) +
      weighted(alignScore, weights.careerAlignment)
  );

  let category: JobMatchReport['recommendationCategory'] = 'Preparation recommended';
  if (mandatoryStatus === 'Not Met') {
    category = 'Mandatory eligibility requirement not met';
  } else if (input.requiredSkills.length === 0 && input.studentSkills.length === 0) {
    category = 'Insufficient information';
  } else if (overall >= 82 && missingRequiredSkills.length === 0) {
    category = 'Strong match';
  } else if (overall >= 68 && missingRequiredSkills.length <= 1) {
    category = 'Suitable to apply';
  } else if (overall >= 50) {
    category = 'Apply while improving specific skills';
  }

  const recommendedActions: string[] = [];
  if (missingRequiredSkills.length > 0) {
    recommendedActions.push(`Close required skill gaps first: ${missingRequiredSkills.slice(0, 4).join(', ')}.`);
  }
  if (input.studentProjectsCount < 2) {
    recommendedActions.push('Build and link at least 2 domain-relevant projects to substantiate practical experience.');
  }
  if (input.studentAssessmentAvg < 60) {
    recommendedActions.push('Complete a verified Learnova skill assessment to strengthen competency evidence.');
  }
  if (recommendedActions.length === 0) {
    recommendedActions.push('Tailor your resume summary to highlight matched projects and proceed to apply.');
  }

  return {
    overallCompatibilityScore: overall,
    resumeMatchScore: resumeLower ? Math.min(100, Math.round((reqScore + expProjScore) / 2)) : reqScore,
    technicalSkillsMatchScore: reqScore,
    mandatoryEligibilityStatus: mandatoryStatus,
    mandatoryEligibilityReasons: mandatoryReasons,
    recommendationCategory: category,
    matchedSkills,
    missingRequiredSkills,
    missingPreferredSkills,
    scoreBreakdown: [
      {
        criterion: 'Required Technical Skills',
        weight: weights.requiredSkills,
        score: reqScore,
        evidence: `${matchedSkills.length}/${input.requiredSkills.length} required skills evidenced.`,
      },
      {
        criterion: 'Experience & Projects',
        weight: weights.experienceAndProjects,
        score: expProjScore,
        evidence: `${input.studentProjectsCount} project(s) and ${input.studentExperienceYears ?? 0} year(s) experience.`,
      },
      {
        criterion: 'Educational Qualifications',
        weight: weights.education,
        score: eduScore,
        evidence: input.studentDegree ? `Degree listed: ${input.studentDegree}.` : 'Degree not specified yet.',
      },
      {
        criterion: 'Preferred Skills',
        weight: weights.preferredSkills,
        score: prefScore,
        evidence: `${matchedPreferredCount}/${input.preferredSkills.length} preferred skills matched.`,
      },
      {
        criterion: 'Role Competencies',
        weight: weights.roleCompetencies,
        score: compScore,
        evidence:
          input.studentAssessmentAvg > 0
            ? `Verified assessment average: ${Math.round(input.studentAssessmentAvg)}%.`
            : 'No verified role assessment submitted yet.',
      },
      {
        criterion: 'Career Alignment',
        weight: weights.careerAlignment,
        score: alignScore,
        evidence: interestHit ? 'Aligns with stated career interests.' : 'Adjacent to stated career interests.',
      },
    ],
    recommendedActions,
    disclaimer:
      'Compatibility evaluates alignment between stated role requirements and documented profile evidence. It is not a hiring guarantee or probability of selection.',
  };
}

export function calculateSkillGap(
  targetRole: string,
  requiredSkills: string[],
  assessedSkills: Record<string, { assessmentScore?: number; solvedCodingProblems?: number; projectCount?: number }>
): SkillGapReport {
  const items: SkillGapItem[] = requiredSkills.map((skill, index) => {
    const key = skill.toLowerCase();
    const ev = assessedSkills[key] || {};
    const assessment = ev.assessmentScore ?? 0;
    const coding = ev.solvedCodingProblems ?? 0;
    const projects = ev.projectCount ?? 0;

    // Never mark a skill mastered merely because a video was watched; require assessment/practical evidence.
    if (assessment >= 75 || (coding >= 3 && projects >= 1)) {
      return {
        skill,
        status: 'existing',
        priority: 'Optional',
        evidenceSource: `Assessment ${assessment}% · ${coding} coding solves · ${projects} project(s)`,
        estimatedHours: 0,
        recommendedAction: `Maintain mastery with timed practice problems in ${skill}.`,
      };
    }

    if (assessment >= 40 || coding >= 1 || projects >= 1) {
      return {
        skill,
        status: 'weak',
        priority: index < 2 ? 'High priority' : 'Medium priority',
        evidenceSource: `Partial practical evidence (Assessment ${assessment}%, ${coding} coding solves)`,
        estimatedHours: 12,
        recommendedAction: `Complete a ${skill} assessment (>=75%) and build one practical mini-project.`,
      };
    }

    return {
      skill,
      status: 'missing',
      priority: index < 2 ? 'Critical' : index < 4 ? 'High priority' : 'Medium priority',
      evidenceSource: 'No verified assessment, coding submission, or project evidence yet.',
      estimatedHours: 20,
      recommendedAction: `Start ${skill} module, solve 5 practice exercises, and verify with a skill assessment.`,
    };
  });

  const missingOrWeak = items.filter((i) => i.status !== 'existing').map((i) => i.skill);
  const topFocus = missingOrWeak.slice(0, 3).join(', ') || targetRole;

  return {
    targetRole,
    items,
    plans: [
      {
        days: 7,
        focusSummary: `Rapid foundation sprint focusing on ${topFocus}.`,
        milestones: [
          `Audit fundamentals and complete baseline diagnostic for ${missingOrWeak[0] || targetRole}.`,
          'Solve 5 core coding/practice exercises with passing test cases.',
        ],
      },
      {
        days: 15,
        focusSummary: 'Core competency build & diagnostic verification.',
        milestones: [
          `Complete practical labs for ${missingOrWeak.slice(0, 2).join(' and ') || targetRole}.`,
          'Pass topic skill assessment at >=75% accuracy.',
        ],
      },
      {
        days: 30,
        focusSummary: 'Applied project implementation & DSA integration.',
        milestones: [
          `Ship 1 portfolio project demonstrating ${topFocus}.`,
          'Complete 15 company-tagged DSA problems and 1 mock interview.',
        ],
      },
      {
        days: 60,
        focusSummary: 'Interview-grade fluency and system architecture.',
        milestones: [
          'Complete 2 end-to-end projects with tests and documentation.',
          'Run 3 role-specific AI mock interviews and refine resume match.',
        ],
      },
      {
        days: 90,
        focusSummary: 'Full placement readiness & targeted applications.',
        milestones: [
          'Achieve >=80% Career Readiness across coding, assessments, and interviews.',
          'Verify target postings with Job Shield and track applications.',
        ],
      },
    ],
  };
}

const KNOWN_SKILLS = [
  'Python', 'Java', 'C++', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express',
  'SQL', 'PostgreSQL', 'Firebase', 'Firestore', 'Docker', 'Kubernetes', 'AWS', 'GCP',
  'Machine Learning', 'Deep Learning', 'NLP', 'PyTorch', 'TensorFlow', 'LangChain',
  'Git', 'REST API', 'GraphQL', 'System Design', 'Data Structures', 'Algorithms', 'Tailwind CSS',
];

export function analyzeResumeDeterministic(
  resumeText: string,
  targetRole: string = 'Software Engineer'
): ResumeAnalysisResult {
  const clean = resumeText.trim();
  const lower = clean.toLowerCase();
  const words = clean.split(/\s+/).filter(Boolean);

  const hasContact = /@|\+91|\bphone\b|\blinkedin\b|\bgithub\b/i.test(clean);
  const hasSummary = /\bsummary\b|\bobjective\b|\bprofile\b/i.test(clean);
  const hasEducation = /\beducation\b|\bb\.?tech\b|\bb\.?e\.?\b|\bm\.?tech\b|\bbachelor\b|\buniversity\b|\bcollege\b/i.test(clean);
  const hasSkills = /\bskills\b|\btechnologies\b|\btech stack\b|\blanguages\b/i.test(clean);
  const hasProjects = /\bprojects?\b|\bbuilt\b|\bdeveloped\b|\bimplemented\b/i.test(clean);
  const hasExperience = /\bexperience\b|\binternship\b|\bintern\b|\bengineer\b|\bdeveloper\b/i.test(clean);
  const hasQuantifiedImpact = /\d+%|\d+x|\b\d{2,}\b/.test(clean);

  const extractedSkills = KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
  const linkMatches = clean.match(/https?:\/\/[^\s)]+/gi) || [];

  const sections = [
    {
      section: 'Contact & Links',
      present: hasContact,
      score: hasContact ? 90 : 25,
      feedback: hasContact
        ? 'Contact details or developer links detected.'
        : 'Add email, phone, GitHub, and LinkedIn links at the top.',
    },
    {
      section: 'Education',
      present: hasEducation,
      score: hasEducation ? 88 : 30,
      feedback: hasEducation
        ? 'Education credentials detected.'
        : 'Include institution, degree, branch, and graduation year.',
    },
    {
      section: 'Technical Skills',
      present: hasSkills && extractedSkills.length >= 3,
      score: Math.min(95, extractedSkills.length * 14 + (hasSkills ? 20 : 0)),
      feedback:
        extractedSkills.length >= 4
          ? `Identified ${extractedSkills.length} technical skills (${extractedSkills.slice(0, 6).join(', ')}).`
          : 'Group languages, frameworks, and cloud tools clearly for quick scanning.',
    },
    {
      section: 'Projects & Impact',
      present: hasProjects,
      score: hasProjects ? (hasQuantifiedImpact ? 90 : 72) : 20,
      feedback: hasProjects
        ? hasQuantifiedImpact
          ? 'Projects section includes measurable figures.'
          : 'Add concrete metrics (latency, throughput, users, test coverage) to project bullets.'
        : 'Add 2–3 original projects with tech stack, architecture, and outcomes.',
    },
    {
      section: 'Experience / Internships',
      present: hasExperience,
      score: hasExperience ? 84 : 50,
      feedback: hasExperience
        ? 'Experience or internship history present.'
        : 'If you are a fresher without internships, emphasize open-source or capstone engineering.',
    },
  ];

  const missingSections = sections.filter((s) => !s.present).map((s) => s.section);
  if (!hasSummary) missingSections.push('Professional Summary');

  const roleKeywords =
    targetRole.toLowerCase().includes('ai') || targetRole.toLowerCase().includes('ml')
      ? ['Python', 'Machine Learning', 'SQL', 'PyTorch', 'NLP', 'REST API']
      : ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'Data Structures'];

  const keywordMatches = roleKeywords.map((keyword) => ({
    keyword,
    found: lower.includes(keyword.toLowerCase()),
  }));

  const overallScore = Math.round(
    sections.reduce((sum, s) => sum + s.score, 0) / sections.length
  );

  const improvements: string[] = [];
  if (words.length < 120) {
    improvements.push('Resume appears short (<120 words); expand project architecture and measurable contributions.');
  }
  if (!hasQuantifiedImpact) {
    improvements.push('Include truthful, verifiable metrics in bullets (e.g., build times, test counts, query improvements).');
  }
  const missingRoleKeywords = keywordMatches.filter((k) => !k.found).map((k) => k.keyword);
  if (missingRoleKeywords.length > 0) {
    improvements.push(
      `Only if genuinely experienced with them, highlight relevant skills for ${targetRole}: ${missingRoleKeywords.join(', ')}.`
    );
  }
  if (linkMatches.length === 0) {
    improvements.push('Add verifiable GitHub or live portfolio URLs.');
  }

  return {
    overallScore,
    readabilityLevel: words.length >= 150 && words.length <= 750 ? 'Clear & concise' : words.length < 150 ? 'Too brief' : 'Dense (>750 words)',
    extractedSkills,
    extractedLinks: linkMatches.slice(0, 10),
    sections,
    missingSections,
    keywordMatches,
    improvements,
    methodologyExplanation:
      'Score averages section completeness (Contact, Education, Skills, Projects, Experience), verifiable metrics, and role-keyword alignment. Formatting checks evaluate structure only and do not guarantee third-party ATS outcomes.',
  };
}

export function evaluateObjectiveAssessment(
  questions: { id: string; correctIndex: number }[],
  answers: Record<string, number>
): { scorePercent: number; correctCount: number; totalCount: number; details: { id: string; correct: boolean }[] } {
  const totalCount = questions.length;
  if (totalCount === 0) {
    return { scorePercent: 0, correctCount: 0, totalCount: 0, details: [] };
  }
  const details = questions.map((q) => ({
    id: q.id,
    correct: answers[q.id] === q.correctIndex,
  }));
  const correctCount = details.filter((d) => d.correct).length;
  return {
    scorePercent: Math.round((correctCount / totalCount) * 100),
    correctCount,
    totalCount,
    details,
  };
}

export function evaluateInterviewTranscript(
  turns: { question: string; answer: string; durationSec?: number }[],
  weights: InterviewWeights = DEFAULT_INTERVIEW_WEIGHTS
) {
  if (turns.length === 0) {
    return {
      overallScore: 0,
      breakdown: [],
      strengths: ['No interview answers recorded yet.'],
      weakAreas: ['Submit answers to receive an evidence-based evaluation.'],
    };
  }

  const avgWords =
    turns.reduce((sum, t) => sum + t.answer.trim().split(/\s+/).filter(Boolean).length, 0) / turns.length;
  const technicalTerms = turns.reduce((count, t) => {
    const matches = t.answer.match(/\b(complexity|o\(n\)|api|database|index|cache|async|promise|auth|schema|tree|graph|dp|test|latency)\b/gi);
    return count + (matches ? matches.length : 0);
  }, 0);
  const structuredResponses = turns.filter((t) =>
    /\b(first|second|because|example|result|trade-off|therefore)\b/i.test(t.answer)
  ).length;

  const scores = {
    technicalKnowledge: Math.min(95, Math.round(45 + technicalTerms * 8)),
    answerRelevance: Math.min(95, Math.round(avgWords >= 25 ? 78 : 40 + avgWords)),
    problemSolving: Math.min(95, Math.round(48 + technicalTerms * 6 + structuredResponses * 7)),
    communicationClarity: Math.min(95, Math.round(avgWords >= 20 && avgWords <= 180 ? 82 : 55)),
    answerStructure: Math.min(95, Math.round(50 + (structuredResponses / turns.length) * 40)),
    timeManagement: 80,
  };

  const totalWeight =
    weights.technicalKnowledge +
    weights.answerRelevance +
    weights.problemSolving +
    weights.communicationClarity +
    weights.answerStructure +
    weights.timeManagement;

  const overallScore = Math.round(
    (scores.technicalKnowledge * weights.technicalKnowledge +
      scores.answerRelevance * weights.answerRelevance +
      scores.problemSolving * weights.problemSolving +
      scores.communicationClarity * weights.communicationClarity +
      scores.answerStructure * weights.answerStructure +
      scores.timeManagement * weights.timeManagement) /
      (totalWeight || 100)
  );

  return {
    overallScore,
    breakdown: [
      { label: 'Technical Knowledge', weight: weights.technicalKnowledge, score: scores.technicalKnowledge },
      { label: 'Answer Relevance', weight: weights.answerRelevance, score: scores.answerRelevance },
      { label: 'Problem Solving', weight: weights.problemSolving, score: scores.problemSolving },
      { label: 'Communication Clarity', weight: weights.communicationClarity, score: scores.communicationClarity },
      { label: 'Answer Structure', weight: weights.answerStructure, score: scores.answerStructure },
      { label: 'Time Management', weight: weights.timeManagement, score: scores.timeManagement },
    ],
    strengths: [
      technicalTerms >= 3
        ? 'Grounded explanations in concrete technical terminology and trade-offs.'
        : 'Addressed interview prompts directly.',
      structuredResponses >= 1
        ? 'Used structured reasoning connectors (context, approach, trade-offs).'
        : 'Maintained concise response pacing.',
    ],
    weakAreas: [
      avgWords < 25 ? 'Responses are brief; elaborate using Situation-Action-Result or architecture trade-offs.' : 'Quantify system constraints and edge cases more explicitly.',
      technicalTerms < 3 ? 'Include time/space complexity and failure-mode considerations.' : 'Validate assumptions with concrete examples.',
    ],
  };
}
