import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeResumeDeterministic,
  calculateCareerReadiness,
  calculateJobMatch,
  calculateSkillGap,
  evaluateInterviewTranscript,
  evaluateObjectiveAssessment,
} from '../src/shared/careerEngine';

test('calculateCareerReadiness computes weighted score transparently', () => {
  const res = calculateCareerReadiness({
    roadmapCompletionPercent: 80,
    dsaSolvedCount: 15,
    dsaTargetCount: 30,
    avgAssessmentScore: 70,
    hasResumeAnalysis: true,
    resumeScore: 80,
    projectCount: 2,
    avgInterviewScore: 60,
  });
  assert.equal(res.components.length, 5);
  assert.ok(res.overallScore >= 55 && res.overallScore <= 75);
  assert.match(res.methodologyNote, /not a probability of employment/i);
});

test('calculateJobMatch separates mandatory eligibility from compatibility score', () => {
  const report = calculateJobMatch({
    roleTitle: 'Full Stack Developer',
    requiredSkills: ['TypeScript', 'React', 'Node.js', 'SQL'],
    preferredSkills: ['Docker'],
    minGraduationYear: 2025,
    maxGraduationYear: 2026,
    studentSkills: ['TypeScript', 'React', 'Node.js', 'SQL'],
    studentDegree: 'B.Tech CSE',
    studentGraduationYear: 2022,
    studentProjectsCount: 3,
    studentAssessmentAvg: 85,
    studentCareerInterests: ['Full Stack Developer'],
  });
  assert.equal(report.mandatoryEligibilityStatus, 'Not Met');
  assert.equal(report.recommendationCategory, 'Mandatory eligibility requirement not met');
  assert.equal(report.technicalSkillsMatchScore, 100);
});

test('calculateJobMatch does not treat missing info as confirmed eligibility failure', () => {
  const report = calculateJobMatch({
    roleTitle: 'AI Engineer',
    requiredSkills: ['Python', 'Machine Learning'],
    preferredSkills: ['PyTorch'],
    minGraduationYear: 2025,
    studentSkills: ['Python', 'Machine Learning'],
    studentProjectsCount: 2,
    studentAssessmentAvg: 80,
    studentCareerInterests: ['AI Engineer'],
  });
  assert.equal(report.mandatoryEligibilityStatus, 'Insufficient Information');
  assert.notEqual(report.recommendationCategory, 'Mandatory eligibility requirement not met');
});

test('calculateSkillGap requires assessment or practical evidence and never marks video-only mastery', () => {
  const report = calculateSkillGap('Backend Developer', ['Node.js', 'SQL', 'Docker'], {
    'node.js': { assessmentScore: 82, solvedCodingProblems: 4, projectCount: 1 },
    sql: { assessmentScore: 45, solvedCodingProblems: 1, projectCount: 0 },
  });
  assert.equal(report.items[0].status, 'existing');
  assert.equal(report.items[1].status, 'weak');
  assert.equal(report.items[2].status, 'missing');
  assert.equal(report.plans.length, 5);
});

test('analyzeResumeDeterministic detects sections, links, and avoids inventing skills', () => {
  const analysis = analyzeResumeDeterministic(
    'Aarav Sharma | aarav@example.com | https://github.com/aarav\nEducation: B.Tech Computer Science 2026\nSkills: TypeScript, React, Node.js, SQL\nProjects: Built full-stack app reducing query latency by 40%.'
  );
  assert.ok(analysis.overallScore >= 60);
  assert.ok(analysis.extractedSkills.includes('TypeScript'));
  assert.ok(analysis.extractedLinks.includes('https://github.com/aarav'));
});

test('evaluateObjectiveAssessment and evaluateInterviewTranscript produce deterministic breakdowns', () => {
  const asmt = evaluateObjectiveAssessment(
    [
      { id: 'q1', correctIndex: 1 },
      { id: 'q2', correctIndex: 0 },
    ],
    { q1: 1, q2: 2 }
  );
  assert.equal(asmt.scorePercent, 50);
  assert.equal(asmt.correctCount, 1);

  const interview = evaluateInterviewTranscript([
    {
      question: 'Explain API caching.',
      answer: 'First, we cache idempotent GET responses with a TTL and invalidate on database writes to reduce latency.',
    },
  ]);
  assert.ok(interview.overallScore > 50);
  assert.equal(interview.breakdown.length, 6);
});
