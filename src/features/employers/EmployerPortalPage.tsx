import { useState, type FormEvent } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Building2, CheckCircle2, ClipboardCheck, Plus, ShieldCheck, Users } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { auth, db, handleFirestoreError, OperationType } from '../../services/firebase';
import { SAMPLE_CURATED_JOBS } from '../../shared/seedCatalog';
import type { EmployerProfile, JobListing } from '../../shared/types';
import { useAppStore } from '../../stores/useAppStore';

interface CandidateRow {
  id: string;
  name: string;
  roleTitle: string;
  readinessScore: number;
  skillsMatched: string[];
  stage: 'New' | 'Shortlisted' | 'Assessment' | 'Interview' | 'Offer' | 'Not Selected';
  reviewerNote: string;
}

const INITIAL_APPLICANTS: CandidateRow[] = [
  {
    id: 'cand-1',
    name: 'Aarav Kulkarni',
    roleTitle: 'Software Engineer Intern',
    readinessScore: 78,
    skillsMatched: ['TypeScript', 'React', 'Node.js', 'SQL'],
    stage: 'Shortlisted',
    reviewerNote: 'Strong TypeScript API project; schedule technical pair round.',
  },
  {
    id: 'cand-2',
    name: 'Meera Nair',
    roleTitle: 'Software Engineer Intern',
    readinessScore: 84,
    skillsMatched: ['TypeScript', 'React', 'Data Structures', 'SQL'],
    stage: 'Assessment',
    reviewerNote: 'Completed assessment with 88% accuracy; human portfolio review pending.',
  },
];

export function EmployerPortalPage() {
  const { userAccount, demoMode } = useAppStore();
  const [tab, setTab] = useState<'company' | 'jobs' | 'candidates' | 'assessments'>('company');

  const [profile, setProfile] = useState<EmployerProfile>({
    uid: auth.currentUser?.uid || userAccount?.uid || 'demo-employer',
    companyName: 'Verified Demo Tech India',
    website: 'https://learnova.dev',
    corporateEmail: 'talent@learnova-demo.example',
    description: 'Engineering product team hiring full-stack and AI engineers with verified role listings.',
    industry: 'Software & Cloud Infrastructure',
    companySize: '51-200',
    recruiterName: 'Rohan Deshmukh',
    verificationStatus: 'pending',
  });

  const [saveFeedback, setSaveFeedback] = useState('');
  const [listings, setListings] = useState<JobListing[]>(SAMPLE_CURATED_JOBS);
  const [jobTitle, setJobTitle] = useState('');
  const [jobType, setJobType] = useState<JobListing['jobType']>('full_time');
  const [workMode, setWorkMode] = useState<JobListing['workMode']>('hybrid');
  const [location, setLocation] = useState('Bengaluru, India');
  const [skillsInput, setSkillsInput] = useState('TypeScript, React, Node.js, SQL');
  const [compensation, setCompensation] = useState('₹10–14 LPA');
  const [applyUrl, setApplyUrl] = useState('https://careers.example.com/swe');
  const [description, setDescription] = useState('');

  const [applicants, setApplicants] = useState<CandidateRow[]>(INITIAL_APPLICANTS);
  const [customAssessments, setCustomAssessments] = useState<
    { id: string; title: string; durationMin: number; skills: string[]; passingScore: number }[]
  >([
    {
      id: 'emp-asmt-1',
      title: 'Full-Stack TypeScript & API Security Screen',
      durationMin: 45,
      skills: ['TypeScript', 'REST APIs', 'SQL'],
      passingScore: 70,
    },
  ]);
  const [newAsmtTitle, setNewAsmtTitle] = useState('');
  const [newAsmtSkills, setNewAsmtSkills] = useState('TypeScript, Node.js, Testing');

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaveFeedback('');
    if (auth.currentUser && auth.currentUser.emailVerified) {
      try {
        await setDoc(
          doc(db, 'employerProfiles', auth.currentUser.uid),
          {
            uid: auth.currentUser.uid,
            companyName: profile.companyName,
            website: profile.website,
            corporateEmail: profile.corporateEmail,
            description: profile.description,
            industry: profile.industry,
            companySize: profile.companySize,
            recruiterName: profile.recruiterName,
            verificationStatus: 'pending',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        setSaveFeedback('Company profile saved to Firestore with verification status: pending admin approval.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `employerProfiles/${auth.currentUser.uid}`);
      }
    } else {
      setSaveFeedback(
        demoMode
          ? 'Preview updated locally. Live employer job publishing requires a verified Firebase account approved by a Learnova Admin.'
          : 'Please sign in and verify your email before submitting company verification to Firestore.'
      );
    }
  };

  const handleCreateJob = async (e: FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !description.trim()) return;

    const jobId = `job_${Date.now()}`;
    const newJob: JobListing = {
      id: jobId,
      employerId: auth.currentUser?.uid || profile.uid,
      title: jobTitle.trim(),
      companyName: profile.companyName,
      jobType,
      workMode,
      location,
      skills: skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      compensation,
      applyUrl,
      deadline: '2026-12-31',
      description: description.trim(),
      source: 'Verified Employer Portal',
      verificationStatus: profile.verificationStatus === 'approved' ? 'Official source confirmed' : 'Unverified',
      publishedAt: new Date().toISOString().slice(0, 10),
      lastCheckedAt: new Date().toISOString().slice(0, 10),
      status: profile.verificationStatus === 'approved' ? 'published' : 'draft',
    };

    if (auth.currentUser && profile.verificationStatus === 'approved') {
      try {
        await setDoc(doc(db, 'jobListings', jobId), {
          id: jobId,
          employerId: auth.currentUser.uid,
          title: newJob.title,
          companyName: newJob.companyName,
          jobType: newJob.jobType,
          workMode: newJob.workMode,
          location: newJob.location,
          skills: newJob.skills,
          compensation: newJob.compensation,
          applyUrl: newJob.applyUrl,
          deadline: newJob.deadline,
          description: newJob.description,
          status: 'published',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `jobListings/${jobId}`);
      }
    }

    setListings((prev) => [newJob, ...prev]);
    setJobTitle('');
    setDescription('');
    setSaveFeedback(
      profile.verificationStatus === 'approved'
        ? 'Job listing published.'
        : 'Saved as Draft. Firestore rules restrict public job publishing until an admin approves your employer verification.'
    );
  };

  const updateApplicantStage = (id: string, stage: CandidateRow['stage']) => {
    setApplicants((prev) => prev.map((c) => (c.id === id ? { ...c, stage } : c)));
  };

  const addAssessment = (e: FormEvent) => {
    e.preventDefault();
    if (!newAsmtTitle.trim()) return;
    setCustomAssessments((prev) => [
      {
        id: `emp-asmt-${Date.now()}`,
        title: newAsmtTitle.trim(),
        durationMin: 45,
        skills: newAsmtSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        passingScore: 70,
      },
      ...prev,
    ]);
    setNewAsmtTitle('');
  };

  return (
    <WorkspaceShell
      title="Employer Talent Portal"
      subtitle="Company verification, verified job publishing, custom coding assessments, and human-reviewed candidate pipelines"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'company', label: 'Company & Verification', icon: Building2 },
              { id: 'jobs', label: 'Job Listings', icon: ShieldCheck },
              { id: 'candidates', label: 'Applicant Pipeline', icon: Users },
              { id: 'assessments', label: 'Hiring Assessments', icon: ClipboardCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors ${
                  tab === item.id
                    ? 'bg-[#8065FF] border-[#8065FF] text-white'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] text-slate-700 dark:text-[#A6B0C8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs font-medium text-slate-600 dark:text-[#A6B0C8]">
          Verification Status:{' '}
          <span
            className={`font-semibold ${
              profile.verificationStatus === 'approved'
                ? 'text-[#14B8A6]'
                : profile.verificationStatus === 'rejected'
                  ? 'text-red-500'
                  : 'text-amber-500'
            }`}
          >
            {profile.verificationStatus}
          </span>
        </div>
      </div>

      {saveFeedback && (
        <div className="p-3.5 rounded-xl border border-[#8065FF]/30 bg-[#8065FF]/10 text-xs">{saveFeedback}</div>
      )}

      {tab === 'company' && (
        <form
          onSubmit={handleSaveProfile}
          className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4"
        >
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="font-display text-lg font-bold">Employer Verification Profile</h2>
              <p className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                Every employer must pass corporate domain & admin verification before publishing live jobs to students.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Company Legal / Brand Name</span>
              <input
                required
                value={profile.companyName}
                onChange={(e) => setProfile({ ...profile, companyName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Official Company Website</span>
              <input
                required
                type="url"
                value={profile.website}
                onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Corporate Recruiter Email</span>
              <input
                required
                type="email"
                value={profile.corporateEmail}
                onChange={(e) => setProfile({ ...profile, corporateEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Recruiter Name</span>
              <input
                required
                value={profile.recruiterName}
                onChange={(e) => setProfile({ ...profile, recruiterName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium">Company Overview</span>
            <textarea
              rows={3}
              value={profile.description}
              onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent"
            />
          </label>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold"
          >
            Submit for Admin Verification
          </button>
        </form>
      )}

      {tab === 'jobs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateJob}
            className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3"
          >
            <h2 className="font-display text-base font-bold">Post Role or Internship</h2>
            <input
              required
              placeholder="Role Title (e.g. Backend Engineer)"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as JobListing['jobType'])}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#10162A] text-xs"
              >
                <option value="full_time">Full-Time</option>
                <option value="internship">Internship</option>
                <option value="apprenticeship">Apprenticeship</option>
                <option value="graduate_program">Graduate Program</option>
              </select>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as JobListing['workMode'])}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#10162A] text-xs"
              >
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
            <input
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <input
              placeholder="Required Skills (comma separated)"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <input
              placeholder="Compensation / Stipend"
              value={compensation}
              onChange={(e) => setCompensation(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <input
              type="url"
              placeholder="Official Apply URL"
              value={applyUrl}
              onChange={(e) => setApplyUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <textarea
              required
              rows={4}
              placeholder="Role responsibilities, eligibility criteria, and interview stages..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{profile.verificationStatus === 'approved' ? 'Publish Listing' : 'Save Draft (Verification Pending)'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {listings.map((job) => (
              <div
                key={job.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold">{job.title}</h3>
                    <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                      {job.companyName} · {job.location} · {job.workMode} · {job.compensation}
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#6D4AFF] dark:text-[#32C8F5]">{job.status}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">{job.description}</p>
                <div className="text-[11px] font-mono text-slate-500 dark:text-[#A6B0C8]">
                  Skills: {job.skills.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'candidates' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-[#14B8A6]/30 bg-[#14B8A6]/10 text-xs">
            Human-in-the-loop Policy: Readiness and skill-match metrics assist prioritization only. Final shortlisting and rejection decisions are exclusively made by human reviewers.
          </div>
          <div className="space-y-3">
            {applicants.map((cand) => (
              <div
                key={cand.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="font-display text-base font-bold">{cand.name}</div>
                  <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                    {cand.roleTitle} · Readiness Index: {cand.readinessScore}/100 · Matched: {cand.skillsMatched.join(', ')}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-[#A6B0C8]">{cand.reviewerNote}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Hiring stage for ${cand.name}`}
                    value={cand.stage}
                    onChange={(e) => updateApplicantStage(cand.id, e.target.value as CandidateRow['stage'])}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#10162A] text-xs font-medium"
                  >
                    <option value="New">New</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Assessment">Assessment</option>
                    <option value="Interview">Interview</option>
                    <option value="Offer">Offer</option>
                    <option value="Not Selected">Not Selected</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'assessments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={addAssessment}
            className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3"
          >
            <h2 className="font-display text-base font-bold">Create Role Assessment</h2>
            <input
              required
              placeholder="Assessment Title"
              value={newAsmtTitle}
              onChange={(e) => setNewAsmtTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <input
              placeholder="Evaluated Skills"
              value={newAsmtSkills}
              onChange={(e) => setNewAsmtSkills(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-transparent text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold"
            >
              Add Hiring Assessment
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {customAssessments.map((asmt) => (
              <div
                key={asmt.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] flex items-center justify-between"
              >
                <div>
                  <div className="font-display text-base font-bold">{asmt.title}</div>
                  <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">
                    {asmt.durationMin} mins · Passing threshold: {asmt.passingScore}% · {asmt.skills.join(', ')}
                  </div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-[#14B8A6]" />
              </div>
            ))}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
