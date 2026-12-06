import { useState } from 'react';
import { Award, CheckCircle2, Circle, ExternalLink, PlayCircle, Search } from 'lucide-react';
import { WorkspaceShell } from '../../components/layout/WorkspaceShell';
import { SEED_COURSES } from '../../shared/seedCatalog';
import { useAppStore } from '../../stores/useAppStore';

export function CoursesPage() {
  const { enrolledCourseIds, enrollCourse, completedLessons, toggleLessonComplete } = useAppStore();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedCourseId, setSelectedCourseId] = useState(SEED_COURSES[0].id);
  const [activeLessonId, setActiveLessonId] = useState(SEED_COURSES[0].modules[0].lessons[0].id);
  const [personalNote, setPersonalNote] = useState('');

  const categories = ['All', ...Array.from(new Set(SEED_COURSES.map((c) => c.category)))];
  const filtered = SEED_COURSES.filter((c) => {
    if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
    if (search && !c.title.toLowerCase().includes(search.toLowerCase()) && !c.skills.join(' ').toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  const activeCourse = SEED_COURSES.find((c) => c.id === selectedCourseId) || SEED_COURSES[0];
  const allLessons = activeCourse.modules.flatMap((m) => m.lessons);
  const activeLesson = allLessons.find((l) => l.id === activeLessonId) || allLessons[0];
  const courseCompletedIds = completedLessons[activeCourse.id] || [];
  const enrolled = enrolledCourseIds.includes(activeCourse.id);

  return (
    <WorkspaceShell title="Learnova Academy" subtitle="Courses, embedded video learning, notes, and completion tracking">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses or skills..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#151D35] text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#8065FF] text-white'
                  : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Course Catalog List */}
        <div className="lg:col-span-4 space-y-3">
          {filtered.map((c) => {
            const isSelected = c.id === activeCourse.id;
            const isEnrolled = enrolledCourseIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCourseId(c.id);
                  setActiveLessonId(c.modules[0].lessons[0].id);
                }}
                className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                  isSelected
                    ? 'border-[#8065FF] bg-[#8065FF]/10'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35]'
                }`}
              >
                <div className="text-[11px] text-slate-500 dark:text-[#A6B0C8]">
                  {c.category} · {c.level} · {c.durationHours}h
                </div>
                <div className="font-display text-sm font-bold mt-1">{c.title}</div>
                <div className="flex items-center justify-between text-xs mt-2">
                  <span className="font-mono">{c.isFree ? 'Free' : `₹${c.priceInr}`}</span>
                  <span className={isEnrolled ? 'text-[#30D6A0]' : 'text-slate-400'}>
                    {isEnrolled ? 'Enrolled' : c.sourceType}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Lesson Player & Curriculum */}
        <div className="lg:col-span-8 space-y-5">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#6D4AFF] dark:text-[#32C8F5] font-medium">
                  {activeCourse.sourceType} · {activeCourse.level}
                </div>
                <h2 className="font-display text-xl font-bold mt-0.5">{activeCourse.title}</h2>
                <p className="text-xs text-slate-600 dark:text-[#A6B0C8] mt-1">{activeCourse.description}</p>
              </div>
              {!enrolled ? (
                <button
                  type="button"
                  onClick={() => enrollCourse(activeCourse.id)}
                  className="px-4 py-2 rounded-xl bg-[#8065FF] hover:bg-[#6D4AFF] text-white text-xs font-semibold whitespace-nowrap"
                >
                  {activeCourse.isFree ? 'Enroll Free' : `Unlock (₹${activeCourse.priceInr})`}
                </button>
              ) : (
                <span className="text-xs font-semibold text-[#30D6A0]">
                  Enrolled · {courseCompletedIds.length}/{allLessons.length} lessons done
                </span>
              )}
            </div>

            {activeLesson && (
              <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-white/10">
                {activeLesson.youtubeId ? (
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-white/10">
                    <iframe
                      title={activeLesson.title}
                      src={`https://www.youtube-nocookie.com/embed/${activeLesson.youtubeId}?rel=0`}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#080B18] space-y-2">
                    <div className="text-xs font-mono text-[#32C8F5]">{activeLesson.type.toUpperCase()}</div>
                    <div className="font-display text-lg font-bold">{activeLesson.title}</div>
                    <p className="text-sm text-slate-600 dark:text-[#A6B0C8]">{activeLesson.summary}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold">{activeLesson.title}</div>
                    <div className="text-xs text-slate-500 dark:text-[#A6B0C8]">{activeLesson.summary}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeLesson.officialDocsUrl && (
                      <a
                        href={activeLesson.officialDocsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium"
                      >
                        <span>Official Docs</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleLessonComplete(activeCourse.id, activeLesson.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#8065FF] text-white text-xs font-semibold"
                    >
                      {courseCompletedIds.includes(activeLesson.id) ? 'Completed' : 'Mark Lesson Complete'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Modules + Personal Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
              <h3 className="font-display text-sm font-bold">Course Syllabus</h3>
              {activeCourse.modules.map((mod) => (
                <div key={mod.id} className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-[#A6B0C8]">{mod.title}</div>
                  {mod.lessons.map((lesson) => {
                    const done = courseCompletedIds.includes(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveLessonId(lesson.id)}
                        className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl text-left text-xs ${
                          lesson.id === activeLesson?.id
                            ? 'bg-[#8065FF]/15 font-semibold'
                            : 'hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {done ? <CheckCircle2 className="w-3.5 h-3.5 text-[#30D6A0] shrink-0" /> : <PlayCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                          <span className="truncate">{lesson.title}</span>
                        </span>
                        <span className="font-mono text-[11px] opacity-70 tabular-nums">{lesson.durationMinutes}m</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-3">
              <label htmlFor="course-notes" className="block font-display text-sm font-bold">Personal Study Notes</label>
              <textarea
                id="course-notes"
                rows={6}
                value={personalNote}
                onChange={(e) => setPersonalNote(e.target.value)}
                placeholder="Write key takeaways, edge cases, or revision prompts for this lesson..."
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs"
              />
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}

export function CertificatesPage() {
  const { studentProfile, enrolledCourseIds, completedLessons } = useAppStore();
  const [lookupId, setLookupId] = useState('LRN-CERT-2026-TS01');
  const [verifiedInfo, setVerifiedInfo] = useState<string | null>(null);

  const eligibleCourses = SEED_COURSES.filter(
    (c) => c.sourceType === 'Learnova Original' && enrolledCourseIds.includes(c.id)
  );

  return (
    <WorkspaceShell title="Certificates & Verification" subtitle="Issued exclusively for eligible Learnova-owned courses and assessments">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Eligible Learnova Courses</h2>
          <p className="text-xs text-slate-600 dark:text-[#A6B0C8]">
            External third-party resources do not issue Learnova certificates. Complete 100% of lessons and quizzes in a Learnova Original course to generate a verifiable certificate ID.
          </p>
          <div className="space-y-3">
            {eligibleCourses.map((c) => {
              const total = c.modules.flatMap((m) => m.lessons).length;
              const done = (completedLessons[c.id] || []).length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <div key={c.id} className="p-4 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold">{c.title}</div>
                    <div className="text-xs text-slate-500 dark:text-[#A6B0C8] mt-0.5">
                      Progress: {done}/{total} lessons ({pct}%)
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <Award className={`w-4 h-4 ${pct === 100 ? 'text-[#30D6A0]' : 'text-slate-400'}`} />
                    <span>{pct === 100 ? 'LRN-CERT-2026-TS01' : 'In Progress'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151D35] space-y-4">
          <h2 className="font-display text-lg font-bold">Public Certificate Verifier</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-[#F7F9FC] dark:bg-[#080B18] text-xs font-mono"
            />
            <button
              type="button"
              onClick={() =>
                setVerifiedInfo(
                  lookupId.trim() === 'LRN-CERT-2026-TS01'
                    ? `Verified Sample Certificate · Holder: ${studentProfile?.fullName || 'Learner'} · Track: Full-Stack TypeScript & Production APIs`
                    : 'No issued certificate record found for that ID.'
                )
              }
              className="px-4 py-2 rounded-xl bg-[#8065FF] text-white text-xs font-semibold"
            >
              Verify ID
            </button>
          </div>
          {verifiedInfo && (
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-[#F7F9FC] dark:bg-[#080B18] text-xs">
              {verifiedInfo}
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
