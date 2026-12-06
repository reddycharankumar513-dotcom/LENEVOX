import { create } from 'zustand';
import type {
  JobApplication,
  JobVerificationReport,
  LearningRoadmap,
  StudentProfile,
  UserAccount,
  UserRole,
} from '../shared/types';
import { ROADMAP_TEMPLATES } from '../shared/seedCatalog';

interface AppState {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  authReady: boolean;
  setAuthReady: (ready: boolean) => void;
  userAccount: UserAccount | null;
  setUserAccount: (account: UserAccount | null) => void;
  studentProfile: StudentProfile | null;
  setStudentProfile: (profile: StudentProfile | null) => void;
  demoMode: boolean;
  enterDemoWorkspace: (role?: UserRole) => void;
  exitDemoWorkspace: () => void;

  // Interactive workspace state (backed by Firestore when authenticated, local preview state in demo mode)
  activeRoadmap: LearningRoadmap;
  setActiveRoadmap: (roadmap: LearningRoadmap) => void;
  toggleMilestone: (milestoneId: string) => void;
  solvedProblemIds: string[];
  markProblemSolved: (problemId: string) => void;
  enrolledCourseIds: string[];
  enrollCourse: (courseId: string) => void;
  completedLessons: Record<string, string[]>;
  toggleLessonComplete: (courseId: string, lessonId: string) => void;
  applications: JobApplication[];
  addApplication: (app: Omit<JobApplication, 'id' | 'ownerId' | 'updatedAt'>) => void;
  updateApplicationStatus: (id: string, status: JobApplication['status']) => void;
  verifications: JobVerificationReport[];
  addVerification: (report: JobVerificationReport) => void;
  assessmentScores: { topic: string; score: number; date: string }[];
  recordAssessmentScore: (topic: string, score: number) => void;
  interviewScores: { role: string; score: number; date: string }[];
  recordInterviewScore: (role: string, score: number) => void;
  resumeScore: number | null;
  setResumeScore: (score: number) => void;
  projects: { id: string; title: string; category: string; stack: string[]; progress: number; repoUrl?: string }[];
  addProject: (proj: { title: string; category: string; stack: string[] }) => void;
  notifications: { id: string; title: string; detail: string; time: string; read: boolean }[];
  markAllNotificationsRead: () => void;
}

const DEFAULT_DEMO_PROFILE: StudentProfile = {
  uid: 'demo-student',
  fullName: 'Aarav Kulkarni',
  institution: 'NIT Surathkal',
  degree: 'B.Tech',
  branch: 'Computer Science & Engineering',
  graduationYear: 2026,
  skills: ['TypeScript', 'React', 'Node.js', 'Python', 'SQL', 'Data Structures'],
  preferredLanguages: ['TypeScript', 'Python'],
  careerInterests: ['Full Stack Developer', 'AI Engineer'],
  targetCompanies: ['Google', 'Atlassian', 'Flipkart'],
  experienceLevel: 'intermediate',
  availableHoursPerWeek: 14,
  careerGoals: 'Build production full-stack & AI engineering skills for 2026 software engineering roles.',
  githubUrl: 'https://github.com/learnova-preview',
  linkedinUrl: 'https://linkedin.com/in/learnova-preview',
  portfolioPublic: true,
  portfolioTheme: 'obsidian',
};

const INITIAL_ROADMAP: LearningRoadmap = {
  id: 'roadmap-fullstack-default',
  ownerId: 'demo-student',
  targetRole: 'Full Stack Developer',
  status: 'active',
  weeklyHours: 14,
  completionPercent: 33,
  milestones: ROADMAP_TEMPLATES['Full Stack Developer'].map((m, idx) => ({
    ...m,
    completed: idx < 2,
  })),
};

export const useAppStore = create<AppState>((set) => ({
  theme: 'dark',
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      return { theme: next };
    }),
  setTheme: (theme) => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
  },
  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  authReady: false,
  setAuthReady: (ready) => set({ authReady: ready }),
  userAccount: null,
  setUserAccount: (account) => set({ userAccount: account }),
  studentProfile: DEFAULT_DEMO_PROFILE,
  setStudentProfile: (profile) => set({ studentProfile: profile }),
  demoMode: false,
  enterDemoWorkspace: (role = 'student') =>
    set({
      demoMode: true,
      userAccount: {
        uid: 'demo-student',
        role,
        displayName: role === 'employer' ? 'Verified Employer Preview' : role === 'super_admin' ? 'Platform Admin Preview' : 'Aarav Kulkarni',
        onboardingCompleted: true,
        status: 'active',
      },
      studentProfile: DEFAULT_DEMO_PROFILE,
    }),
  exitDemoWorkspace: () => set({ demoMode: false, userAccount: null }),

  activeRoadmap: INITIAL_ROADMAP,
  setActiveRoadmap: (roadmap) => set({ activeRoadmap: roadmap }),
  toggleMilestone: (milestoneId) =>
    set((state) => {
      const updated = state.activeRoadmap.milestones.map((m) =>
        m.id === milestoneId ? { ...m, completed: !m.completed } : m
      );
      const doneCount = updated.filter((m) => m.completed).length;
      const pct = updated.length > 0 ? Math.round((doneCount / updated.length) * 100) : 0;
      return {
        activeRoadmap: {
          ...state.activeRoadmap,
          milestones: updated,
          completionPercent: pct,
        },
      };
    }),
  solvedProblemIds: ['two-sum-indices', 'balanced-brackets-validator'],
  markProblemSolved: (problemId) =>
    set((state) => ({
      solvedProblemIds: state.solvedProblemIds.includes(problemId)
        ? state.solvedProblemIds
        : [...state.solvedProblemIds, problemId],
    })),
  enrolledCourseIds: ['course-fullstack-ts', 'course-dsa-interview'],
  enrollCourse: (courseId) =>
    set((state) => ({
      enrolledCourseIds: state.enrolledCourseIds.includes(courseId)
        ? state.enrolledCourseIds
        : [...state.enrolledCourseIds, courseId],
    })),
  completedLessons: {
    'course-fullstack-ts': ['l1'],
  },
  toggleLessonComplete: (courseId, lessonId) =>
    set((state) => {
      const prev = state.completedLessons[courseId] || [];
      const next = prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId];
      return {
        completedLessons: {
          ...state.completedLessons,
          [courseId]: next,
        },
      };
    }),
  applications: [
    {
      id: 'app-sample-1',
      ownerId: 'demo-student',
      jobTitle: 'Software Engineer Intern',
      company: 'Verified Demo Tech India',
      status: 'Preparing',
      jobUrl: 'https://careers.google.com',
      deadline: '2026-12-31',
      notes: 'Completing remaining SQL and Node.js backend checkpoints before submitting.',
      matchScore: 78,
      resumeVersion: 'FullStack_v2',
      checklist: [
        { id: 'c1', label: 'Verify URL via Job Shield', done: true },
        { id: 'c2', label: 'Tailor project impact bullets', done: false },
      ],
      updatedAt: '2026-12-06',
    },
  ],
  addApplication: (app) =>
    set((state) => ({
      applications: [
        {
          ...app,
          id: `app_${Date.now()}`,
          ownerId: state.userAccount?.uid || 'demo-student',
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        ...state.applications,
      ],
    })),
  updateApplicationStatus: (id, status) =>
    set((state) => ({
      applications: state.applications.map((a) =>
        a.id === id ? { ...a, status, updatedAt: new Date().toISOString().slice(0, 10) } : a
      ),
    })),
  verifications: [],
  addVerification: (report) =>
    set((state) => ({ verifications: [report, ...state.verifications].slice(0, 20) })),
  assessmentScores: [{ topic: 'Data Structures & Algorithms', score: 78, date: '2026-12-04' }],
  recordAssessmentScore: (topic, score) =>
    set((state) => ({
      assessmentScores: [{ topic, score, date: new Date().toISOString().slice(0, 10) }, ...state.assessmentScores],
    })),
  interviewScores: [{ role: 'Full Stack Developer', score: 74, date: '2026-12-05' }],
  recordInterviewScore: (role, score) =>
    set((state) => ({
      interviewScores: [{ role, score, date: new Date().toISOString().slice(0, 10) }, ...state.interviewScores],
    })),
  resumeScore: 76,
  setResumeScore: (score) => set({ resumeScore: score }),
  projects: [
    {
      id: 'proj-1',
      title: 'Distributed Rate-Limited API Gateway',
      category: 'Web development',
      stack: ['TypeScript', 'Express', 'Redis', 'Docker'],
      progress: 80,
      repoUrl: 'https://github.com/learnova-preview/api-gateway',
    },
  ],
  addProject: (proj) =>
    set((state) => ({
      projects: [
        {
          id: `proj_${Date.now()}`,
          title: proj.title,
          category: proj.category,
          stack: proj.stack,
          progress: 15,
        },
        ...state.projects,
      ],
    })),
  notifications: [
    {
      id: 'notif-1',
      title: 'Daily Algorithm Sprint Active',
      detail: 'Solve Target Pair Sum Indices & Balanced Delimiter Validator in Learnova CodeLab.',
      time: 'Today',
      read: false,
    },
    {
      id: 'notif-2',
      title: 'Career Readiness Breakdown Updated',
      detail: 'Your preparation metrics reflect 2 solved DSA problems and 1 active project.',
      time: 'Yesterday',
      read: false,
    },
  ],
  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
}));
