import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  loginWithEmail,
  OperationType,
  registerWithEmail,
  resetUserPassword,
  signInWithGooglePopup,
} from '../services/firebase';
import { useAppStore } from '../stores/useAppStore';
import { PublicHeader } from '../components/layout/PublicHeader';
import type { ExperienceLevel } from '../shared/types';
import { CAREER_ROLE_OPTIONS } from '../shared/seedCatalog';

export function AuthPage() {
  const navigate = useNavigate();
  const { enterDemoWorkspace, setUserAccount } = useAppStore();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [roleChoice, setRoleChoice] = useState<'student' | 'employer'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const syncUserAccount = async (uid: string, name: string, userEmail: string) => {
    try {
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          role: roleChoice,
          displayName: name || 'Learnova User',
          onboardingCompleted: roleChoice === 'employer',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await setDoc(
        doc(db, 'users', uid, 'private', 'info'),
        {
          uid,
          email: userEmail,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setUserAccount({
        uid,
        role: roleChoice,
        displayName: name || 'Learnova User',
        onboardingCompleted: roleChoice === 'employer',
        status: 'active',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const cred = await signInWithGooglePopup();
      if (cred.user) {
        await syncUserAccount(cred.user.uid, cred.user.displayName || 'Learnova Learner', cred.user.email || '');
        navigate(roleChoice === 'employer' ? '/employer' : '/onboarding');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'reset') {
        await resetUserPassword(email);
        setInfo('Password reset email sent if an account exists for that address.');
        return;
      }
      if (mode === 'register') {
        const cred = await registerWithEmail(email, password);
        if (cred.user) {
          setInfo('Account created and verification email dispatched. Please verify your email before writing protected records.');
          setUserAccount({
            uid: cred.user.uid,
            role: roleChoice,
            displayName: fullName || email.split('@')[0],
            onboardingCompleted: false,
            status: 'active',
          });
          navigate(roleChoice === 'employer' ? '/employer' : '/onboarding');
        }
        return;
      }
      const cred = await loginWithEmail(email, password);
      if (cred.user) {
        setUserAccount({
          uid: cred.user.uid,
          role: roleChoice,
          displayName: cred.user.displayName || email.split('@')[0],
          onboardingCompleted: true,
          status: 'active',
        });
        navigate(roleChoice === 'employer' ? '/employer' : '/app');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF]">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold">
              {mode === 'login' ? 'Sign in to Learnova' : mode === 'register' ? 'Create Learnova account' : 'Reset password'}
            </h1>
            <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">
              Secured with Firebase Authentication. Admin access is restricted to verified platform administrators.
            </p>
          </div>

          <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#080B18]">
            <button
              type="button"
              onClick={() => setRoleChoice('student')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                roleChoice === 'student'
                  ? 'bg-white dark:bg-[#151D35] text-slate-900 dark:text-[#F5F7FF] shadow-sm'
                  : 'text-slate-600 dark:text-[#A6B0C8]'
              }`}
            >
              Student / Job Seeker
            </button>
            <button
              type="button"
              onClick={() => setRoleChoice('employer')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                roleChoice === 'employer'
                  ? 'bg-white dark:bg-[#151D35] text-slate-900 dark:text-[#F5F7FF] shadow-sm'
                  : 'text-slate-600 dark:text-[#A6B0C8]'
              }`}
            >
              Employer
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#10162A] hover:bg-slate-50 dark:hover:bg-white/5 text-sm font-semibold transition-colors"
          >
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
            <span>or use email</span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium mb-1">Full name</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm"
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium mb-1">Email address</label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm"
              />
            </div>
            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium mb-1">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm"
                />
              </div>
            )}

            {error && <p className="text-xs text-[#FF647C]">{error}</p>}
            {info && <p className="text-xs text-[#30D6A0]">{info}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-sm font-semibold disabled:opacity-60 transition-colors"
            >
              {loading
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-[#A6B0C8]">
            {mode === 'login' ? (
              <>
                <button type="button" onClick={() => setMode('register')} className="hover:text-[#8065FF]">
                  Need an account? Register
                </button>
                <button type="button" onClick={() => setMode('reset')} className="hover:text-[#8065FF]">
                  Forgot password?
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setMode('login')} className="hover:text-[#8065FF]">
                Back to Sign In
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
            <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">
              Want to inspect every feature before signing in?
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  enterDemoWorkspace('student');
                  navigate('/app');
                }}
                className="py-2 px-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                Student Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  enterDemoWorkspace('employer');
                  navigate('/employer');
                }}
                className="py-2 px-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                Employer Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  enterDemoWorkspace('super_admin');
                  navigate('/admin');
                }}
                className="py-2 px-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                Admin Demo
              </button>
            </div>
            <Link to="/" className="block text-center text-xs text-slate-500 hover:text-[#8065FF] pt-1">
              Return to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export function StudentOnboardingPage() {
  const navigate = useNavigate();
  const { studentProfile, setStudentProfile, userAccount, setUserAccount } = useAppStore();
  const [fullName, setFullName] = useState(studentProfile?.fullName || '');
  const [institution, setInstitution] = useState(studentProfile?.institution || '');
  const [degree, setDegree] = useState(studentProfile?.degree || 'B.Tech');
  const [branch, setBranch] = useState(studentProfile?.branch || 'Computer Science');
  const [graduationYear, setGraduationYear] = useState(studentProfile?.graduationYear || 2026);
  const [skillsInput, setSkillsInput] = useState((studentProfile?.skills || ['TypeScript', 'Python', 'SQL']).join(', '));
  const [targetRole, setTargetRole] = useState(studentProfile?.careerInterests?.[0] || 'Full Stack Developer');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(studentProfile?.experienceLevel || 'intermediate');
  const [hours, setHours] = useState(studentProfile?.availableHoursPerWeek || 12);
  const [githubUrl, setGithubUrl] = useState(studentProfile?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(studentProfile?.linkedinUrl || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const uid = auth.currentUser?.uid || userAccount?.uid || 'demo-student';
    const nextProfile = {
      uid,
      fullName: fullName.trim() || 'Learnova Learner',
      institution: institution.trim(),
      degree: degree.trim(),
      branch: branch.trim(),
      graduationYear: Number(graduationYear),
      skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
      preferredLanguages: ['TypeScript', 'Python'],
      careerInterests: [targetRole],
      targetCompanies: ['Google', 'Flipkart', 'TCS'],
      experienceLevel,
      availableHoursPerWeek: Number(hours),
      careerGoals: `Preparing for ${targetRole} roles`,
      githubUrl: githubUrl.trim(),
      linkedinUrl: linkedinUrl.trim(),
      portfolioPublic: true,
      portfolioTheme: 'obsidian' as const,
    };

    try {
      if (auth.currentUser && auth.currentUser.emailVerified) {
        await setDoc(
          doc(db, 'studentProfiles', uid),
          { ...nextProfile, updatedAt: serverTimestamp() },
          { merge: true }
        );
        await setDoc(
          doc(db, 'users', uid),
          { onboardingCompleted: true, updatedAt: serverTimestamp() },
          { merge: true }
        );
      }
      setStudentProfile(nextProfile);
      if (userAccount) setUserAccount({ ...userAccount, onboardingCompleted: true });
      navigate('/app');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `studentProfiles/${uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#080B18] text-slate-900 dark:text-[#F5F7FF] py-10 px-4">
      <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-6">
        <div>
          <p className="text-xs font-medium text-[#6D4AFF] dark:text-[#32C8F5]">Student Onboarding</p>
          <h1 className="font-display text-2xl font-bold mt-1">Personalize your Career Intelligence</h1>
          <p className="text-xs text-slate-600 dark:text-[#A6B0C8] mt-1">
            Used to tailor learning roadmaps, skill gap diagnostics, and Job Match compatibility. Optional links can be updated anytime.
          </p>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="ob-name" className="block text-xs font-medium mb-1">Full name</label>
            <input id="ob-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm" />
          </div>
          <div>
            <label htmlFor="ob-inst" className="block text-xs font-medium mb-1">Educational institution</label>
            <input id="ob-inst" value={institution} onChange={(e) => setInstitution(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm" />
          </div>
          <div>
            <label htmlFor="ob-grad" className="block text-xs font-medium mb-1">Graduation year</label>
            <input id="ob-grad" type="number" min={1990} max={2035} value={graduationYear} onChange={(e) => setGraduationYear(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm tabular-nums" />
          </div>
          <div>
            <label htmlFor="ob-deg" className="block text-xs font-medium mb-1">Degree</label>
            <input id="ob-deg" value={degree} onChange={(e) => setDegree(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm" />
          </div>
          <div>
            <label htmlFor="ob-branch" className="block text-xs font-medium mb-1">Branch / Specialization</label>
            <input id="ob-branch" value={branch} onChange={(e) => setBranch(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm" />
          </div>
          <div>
            <label htmlFor="ob-role" className="block text-xs font-medium mb-1">Primary target career path</label>
            <select id="ob-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm">
              {CAREER_ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ob-exp" className="block text-xs font-medium mb-1">Experience level</label>
            <select id="ob-exp" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="working_professional">Working Professional</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ob-skills" className="block text-xs font-medium mb-1">Current skills (comma-separated)</label>
            <input id="ob-skills" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm" />
          </div>
          <div>
            <label htmlFor="ob-hours" className="block text-xs font-medium mb-1">Weekly study hours</label>
            <input id="ob-hours" type="number" min={2} max={70} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm tabular-nums" />
          </div>
          <div>
            <label htmlFor="ob-github" className="block text-xs font-medium mb-1">GitHub URL (optional)</label>
            <input id="ob-github" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => navigate('/app')} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold">
              Skip for now
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold">
              {saving ? 'Saving...' : 'Save & Generate Recommendations'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
