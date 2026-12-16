import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileUp,
  FolderPlus,
  GraduationCap,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Star,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  NEPALI_CLASS_NUMBERS,
  normalizeClassLabelForUi,
  resolveItemClassroomId,
  toNepaliClassLabel,
} from '../lib/classroomLogic';
import type { Book, ClassroomRecord, ContentLanguage, Subject } from '../types';

export type ClassroomStudioSection =
  | 'classrooms'
  | 'subjects'
  | 'books'
  | 'completed-classes'
  | 'archived-books';

interface ParentClassroomStudioProps {
  section: ClassroomStudioSection;
  onJumpToPdfUpload: (opts?: { classroomId?: string; subjectId?: string; replaceBookId?: string }) => void;
  onJumpToChapters: (bookId: string) => void;
}

const COLOR_OPTIONS = ['blue', 'rose', 'amber', 'emerald', 'violet', 'teal'] as const;
const LANGUAGE_OPTIONS: Array<{ value: ContentLanguage; label: string }> = [
  { value: 'bilingual', label: 'नेपाली + English' },
  { value: 'ne', label: 'नेपाली (Nepali)' },
  { value: 'en', label: 'English' },
  { value: 'ur', label: 'اردو (Urdu)' },
];

export const ParentClassroomStudio: React.FC<ParentClassroomStudioProps> = ({
  section,
  onJumpToPdfUpload,
  onJumpToChapters,
}) => {
  const {
    classrooms,
    activeClassroom,
    subjects,
    books,
    chaptersByBook,
    createClassroom,
    setActiveClassroom,
    completeAndArchiveClassroom,
    restoreArchivedClassroom,
    setArchivedClassStudentAccess,
    promoteStudentToNewClass,
    getClassroomProgressSummary,
    addSubject,
    updateSubject,
    archiveSubject,
    restoreSubject,
    updateBookDetails,
    archiveBook,
    restoreBook,
    openBookReader,
    showToast,
  } = useSchool();

  const [selectedClassFilter, setSelectedClassFilter] = useState<string>(
    activeClassroom?.id || classrooms[0]?.id || ''
  );

  // Create Classroom state (कक्षा १ देखि कक्षा १० सम्म)
  const [newGradeNum, setNewGradeNum] = useState<number>(() => {
    const maxGrade = classrooms.reduce((m, c) => Math.max(m, c.gradeNumber), 1);
    return Math.min(10, maxGrade + 1);
  });
  const [newClassName, setNewClassName] = useState('');
  const [newClassYear, setNewClassYear] = useState('2084 BS (2027-2028)');
  const [newClassDesc, setNewClassDesc] = useState('');
  const [makeNewActive, setMakeNewActive] = useState(true);

  // Promote modal state
  const [promoteFromClass, setPromoteFromClass] = useState<ClassroomRecord | null>(null);
  const [promoteNextGrade, setPromoteNextGrade] = useState<number>(2);
  const [promoteNextName, setPromoteNextName] = useState('');
  const [promoteNextYear, setPromoteNextYear] = useState('2084 BS (2027-2028)');

  // Subject form state
  const [subName, setSubName] = useState('');
  const [subLang, setSubLang] = useState<ContentLanguage>('bilingual');
  const [subColor, setSubColor] = useState<string>('blue');
  const [subDesc, setSubDesc] = useState('');
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  // Book Edit modal state
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bookTitleDraft, setBookTitleDraft] = useState('');
  const [bookAuthorDraft, setBookAuthorDraft] = useState('');
  const [bookPublisherDraft, setBookPublisherDraft] = useState('');
  const [bookLangDraft, setBookLangDraft] = useState<ContentLanguage>('bilingual');
  const [bookVersionDraft, setBookVersionDraft] = useState('1.0');
  const [bookDescDraft, setBookDescDraft] = useState('');
  const [bookSubjectDraft, setBookSubjectDraft] = useState('');
  const [bookClassDraft, setBookClassDraft] = useState('');
  const [bookReadModeDraft, setBookReadModeDraft] = useState<'digital_text' | 'original_pdf'>('digital_text');
  const [bookEditErr, setBookEditErr] = useState<string | null>(null);

  // Confirmation dialog state (Parent Confirmation before delete/archive)
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const effectiveClassFilter = selectedClassFilter || activeClassroom?.id || classrooms[0]?.id || '';

  const activeClassrooms = useMemo(
    () => classrooms.filter((c) => c.status === 'active'),
    [classrooms]
  );
  const completedClassrooms = useMemo(
    () => classrooms.filter((c) => c.status === 'completed' || c.status === 'archived'),
    [classrooms]
  );

  const classSubjects = useMemo(
    () =>
      subjects.filter(
        (s) =>
          s.status !== 'archived' &&
          (!effectiveClassFilter || resolveItemClassroomId(s.classroomId) === effectiveClassFilter)
      ),
    [subjects, effectiveClassFilter]
  );

  const classBooks = useMemo(
    () =>
      books.filter(
        (b) =>
          b.status !== 'archived' &&
          (!effectiveClassFilter || resolveItemClassroomId(b.classroomId) === effectiveClassFilter)
      ),
    [books, effectiveClassFilter]
  );

  const archivedBooks = useMemo(() => books.filter((b) => b.status === 'archived'), [books]);
  const archivedSubjects = useMemo(() => subjects.filter((s) => s.status === 'archived'), [subjects]);

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createClassroom({
      gradeNumber: newGradeNum,
      name: newClassName.trim() || undefined,
      academicYear: newClassYear.trim() || '2084 BS',
      description: newClassDesc.trim() || undefined,
      makeActive: makeNewActive,
    });
    setSelectedClassFilter(created.id);
    setNewClassName('');
    setNewClassDesc('');
    setNewGradeNum(Math.min(10, created.gradeNumber + 1));
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) {
      showToast('कृपया विषयको नाम लेख्नुहोस्।');
      return;
    }
    if (editingSubject) {
      await updateSubject(editingSubject.id, {
        name: subName.trim(),
        language: subLang,
        colorKey: subColor,
        coverColor: subColor,
        description: subDesc.trim(),
        classroomId: effectiveClassFilter,
      });
      setEditingSubject(null);
    } else {
      await addSubject({
        name: subName.trim(),
        language: subLang,
        colorKey: subColor,
        coverColor: subColor,
        iconKey: 'book-open',
        description: subDesc.trim(),
        classroomId: effectiveClassFilter,
      });
      showToast(`नयाँ विषय "${subName.trim()}" जोडियो!`);
    }
    setSubName('');
    setSubDesc('');
  };

  const openBookEditor = (bk: Book) => {
    setEditingBook(bk);
    setBookTitleDraft(bk.title);
    setBookAuthorDraft(bk.author || '');
    setBookPublisherDraft(bk.publisher || '');
    setBookLangDraft(bk.language || 'bilingual');
    setBookVersionDraft(bk.version || '1.0');
    setBookDescDraft(bk.description || '');
    setBookSubjectDraft(bk.subjectId);
    setBookClassDraft(resolveItemClassroomId(bk.classroomId));
    setBookReadModeDraft(bk.preferredReadingMode || (bk.hasExtractedText ? 'digital_text' : 'original_pdf'));
    setBookEditErr(null);
  };

  const handleSaveBookEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    setBookEditErr(null);
    const sub = subjects.find((s) => s.id === bookSubjectDraft);
    const cls = classrooms.find((c) => c.id === bookClassDraft);
    try {
      await updateBookDetails(editingBook.id, {
        title: bookTitleDraft.trim(),
        author: bookAuthorDraft.trim() || undefined,
        publisher: bookPublisherDraft.trim() || undefined,
        language: bookLangDraft,
        version: bookVersionDraft.trim() || '1.0',
        description: bookDescDraft.trim() || undefined,
        subjectId: bookSubjectDraft || editingBook.subjectId,
        subjectName: sub?.name || editingBook.subjectName,
        classroomId: bookClassDraft,
        classLevel: cls?.name || editingBook.classLevel,
        preferredReadingMode: bookReadModeDraft,
      });
      setEditingBook(null);
    } catch (err) {
      setBookEditErr(err instanceof Error ? err.message : 'किताब अपडेट गर्न सकिएन।');
    }
  };

  return (
    <div className="space-y-6">
      {/* ==================== 1. MY CLASSROOMS ==================== */}
      {section === 'classrooms' && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                  मेरो कक्षा प्रणाली (कक्षा १ देखि कक्षा १० सम्म)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  नेपाली शिक्षा प्रणालीअनुसार कक्षा १ देखि कक्षा १० सम्म अलग-अलग कक्षा, विषय र किताब व्यवस्थापन गर्नुहोस्। शैक्षिक वर्ष सकिएपछि पुरानो कक्षा बन्द (Archive) गरी विद्यार्थीलाई अर्को कक्षामा Promote गर्नुहोस्।
                </p>
              </div>
              <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                चालू कक्षा: {normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber)}
              </span>
            </div>

            {/* Active Classrooms Grid */}
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeClassrooms.map((cls) => {
                const summary = getClassroomProgressSummary(cls.id);
                const isCurrent = activeClassroom?.id === cls.id;
                const displayName = normalizeClassLabelForUi(cls.name, cls.gradeNumber);
                const canPromoteFurther = cls.gradeNumber < 10;
                const nextClassNum = Math.min(10, cls.gradeNumber + 1);
                return (
                  <div
                    key={cls.id}
                    className={`rounded-2xl border p-4 transition ${
                      isCurrent
                        ? 'border-blue-500 bg-blue-50/40 dark:border-blue-600 dark:bg-blue-950/20'
                        : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            {displayName}
                          </h3>
                          {isCurrent && (
                            <span className="rounded-md bg-blue-700 px-2 py-0.5 text-[10px] font-bold text-white">
                              चालू कक्षा (Active)
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {toNepaliClassLabel(cls.gradeNumber)} · शैक्षिक सत्र: {cls.academicYear} · सुरु:{' '}
                          {new Date(cls.startedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                        <Star className="h-3.5 w-3.5" />
                        {summary?.learningStars ?? 0}
                      </span>
                    </div>

                    {summary && (
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-white p-2 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500">विषयहरू</p>
                          <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                            {summary.activeSubjectsCount}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white p-2 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500">किताबहरू</p>
                          <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                            {summary.completedBooks}/{summary.totalBooks}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white p-2 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500">पाठहरू</p>
                          <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                            {summary.completedChapters}/{summary.totalChapters}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => void setActiveClassroom(cls.id)}
                          className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                        >
                          चालू कक्षा बनाउनुहोस्
                        </button>
                      )}
                      {canPromoteFurther && (
                        <button
                          type="button"
                          onClick={() => {
                            setPromoteFromClass(cls);
                            setPromoteNextGrade(nextClassNum);
                            setPromoteNextName('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          {toNepaliClassLabel(nextClassNum)} मा Promote गर्नुहोस्
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: `"${displayName}" बन्द र Archive गर्नुहोस्?`,
                            message:
                              'यो कक्षा समाप्त/बन्द (Archive) हुनेछ। यसका सबै किताब, PDF, नोट्स, क्विज नतिजा र प्रगति सुरक्षित रहनेछन्। अभिभावकले अनुमति नदिएसम्म विद्यार्थीले बन्द कक्षा खोल्न सक्ने छैनन् र तपाईंले जुनसुकै बेला पुनः खोल्न सक्नुहुन्छ।',
                            confirmLabel: 'कक्षा बन्द / Archive गर्नुहोस्',
                            onConfirm: async () => {
                              await completeAndArchiveClassroom(cls.id);
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        कक्षा बन्द / Archive
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Create New Class Form */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderPlus className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              नयाँ कक्षा बनाउनुहोस् (कक्षा १ देखि कक्षा १० सम्म)
            </h3>
            <form onSubmit={(e) => void handleCreateClassroom(e)} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  कक्षा छान्नुहोस्
                </label>
                <select
                  value={newGradeNum}
                  onChange={(e) => setNewGradeNum(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {NEPALI_CLASS_NUMBERS.map((num) => (
                    <option key={num} value={num}>
                      {toNepaliClassLabel(num)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  कक्षाको नाम (वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder={toNepaliClassLabel(newGradeNum)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  शैक्षिक वर्ष (Academic Year)
                </label>
                <input
                  type="text"
                  value={newClassYear}
                  onChange={(e) => setNewClassYear(e.target.value)}
                  placeholder="2084 BS (2027-2028)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  विवरण (वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={newClassDesc}
                  onChange={(e) => setNewClassDesc(e.target.value)}
                  placeholder="संक्षिप्त विवरण"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="sm:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={makeNewActive}
                    onChange={(e) => setMakeNewActive(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  तुरुन्त यो कक्षालाई चालू कक्षा (Active) बनाउनुहोस्
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" />
                  नयाँ कक्षा बनाउनुहोस्
                </button>
              </div>
            </form>
          </section>
        </>
      )}

      {/* ==================== 2. SUBJECTS MANAGEMENT ==================== */}
      {section === 'subjects' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                Dynamic Subjects Management
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                कुनै पनि Class मा नेपाली, English, Mathematics, Science, Social Studies, Computer वा अन्य Subject थप्नुहोस्।
              </p>
            </div>
            <select
              value={effectiveClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {normalizeClassLabelForUi(c.name, c.gradeNumber)} (
                  {c.status === 'active' ? 'चालू कक्षा' : 'बन्द / Archive'})
                </option>
              ))}
            </select>
          </div>

          <form
            onSubmit={(e) => void handleSaveSubject(e)}
            className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/40"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Subject Name *
              </label>
              <input
                type="text"
                required
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="उदाहरण: Science / Social Studies"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Language
              </label>
              <select
                value={subLang}
                onChange={(e) => setSubLang(e.target.value as ContentLanguage)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cover Color
              </label>
              <select
                value={subColor}
                onChange={(e) => setSubColor(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {COLOR_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description
              </label>
              <input
                type="text"
                value={subDesc}
                onChange={(e) => setSubDesc(e.target.value)}
                placeholder="संक्षिप्त विवरण"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="sm:col-span-4 flex items-center justify-end gap-2">
              {editingSubject && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubject(null);
                    setSubName('');
                    setSubDesc('');
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Save className="h-3.5 w-3.5" />
                {editingSubject ? 'Subject अपडेट गर्नुहोस्' : 'नयाँ Subject थप्नुहोस्'}
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {classSubjects.map((sub) => {
              const subBookCount = books.filter((b) => b.subjectId === sub.id && b.status !== 'archived').length;
              return (
                <div
                  key={sub.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {sub.name}
                      </h3>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {subBookCount} Books · {(sub.language || 'bilingual').toUpperCase()}
                      </span>
                    </div>
                    {sub.description && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{sub.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToPdfUpload({ classroomId: effectiveClassFilter, subjectId: sub.id })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300"
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      Add Book / PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubject(sub);
                        setSubName(sub.name);
                        setSubLang(sub.language || 'bilingual');
                        setSubColor(sub.coverColor || sub.colorKey || 'blue');
                        setSubDesc(sub.description || '');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: `"${sub.name}" Archive गर्नुहोस्?`,
                          message:
                            'विषय सुरक्षित रूपमा Archive हुनेछ (स्थायी रूपमा Delete हुँदैन)। तपाईंले जुनसुकै बेला Archived Books & Subjects बाट Restore गर्न सक्नुहुन्छ।',
                          confirmLabel: 'सुरक्षित Archive गर्नुहोस्',
                          onConfirm: async () => {
                            await archiveSubject(sub.id);
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-900/50 dark:text-amber-300"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive गर्नुहोस्
                    </button>
                  </div>
                </div>
              );
            })}
            {classSubjects.length === 0 && (
              <p className="col-span-full rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                यो Class मा अझै कुनै Subject छैन। माथिको फारमबाट पहिलो Subject थप्नुहोस्।
              </p>
            )}
          </div>
        </section>
      )}

      {/* ==================== 3. BOOKS LIBRARY MANAGEMENT ==================== */}
      {section === 'books' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                Dynamic Books Library (Parent Control)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                प्रत्येक कक्षाका किताबहरू पूर्ण रूपमा अलग र सुरक्षित रहन्छन्। Delete गर्नुको सट्टा सुरक्षित Archive प्रयोग गर्नुहोस्।
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={effectiveClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">सबै कक्षा (All Classes)</option>
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {normalizeClassLabelForUi(c.name, c.gradeNumber)} (
                    {c.status === 'active' ? 'चालू' : 'Archive'})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onJumpToPdfUpload({ classroomId: effectiveClassFilter })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <FileUp className="h-3.5 w-3.5" />
                Add / Upload PDF Book
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {classBooks.map((bk) => {
              const chCount = (chaptersByBook[bk.id] || []).length;
              return (
                <div
                  key={bk.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                        {bk.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {bk.subjectName} · {bk.classLevel} · v{bk.version || '1.0'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {bk.totalPages} Pages · {chCount} Chapters ·{' '}
                        {bk.hasExtractedText || (bk.chunkCount ?? 0) > 0
                          ? 'Digital Text Ready'
                          : 'Original PDF Mode'}
                        {bk.author ? ` · ${bk.author}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        bk.conversionStatus === 'approved_smart_book' || (bk.chunkCount ?? 0) > 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {bk.conversionStatus === 'approved_smart_book'
                        ? 'SMART BOOK'
                        : (bk.chunkCount ?? 0) > 0
                          ? 'INDEXED'
                          : 'PDF'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => openBookReader(bk.id, 1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview Book
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToChapters(bk.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-300"
                    >
                      Chapters ({chCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => openBookEditor(bk)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToPdfUpload({
                          classroomId: resolveItemClassroomId(bk.classroomId),
                          subjectId: bk.subjectId,
                          replaceBookId: bk.id,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Replace PDF
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: `"${bk.title}" Archive गर्नुहोस्?`,
                          message:
                            'किताब र यसका सबै नोट्स, पाठ र प्रगति सुरक्षित Archive मा जानेछन् (स्थायी Delete हुँदैन)। तपाईंले जुनसुकै बेला Restore गर्न सक्नुहुन्छ।',
                          confirmLabel: 'सुरक्षित Archive गर्नुहोस्',
                          onConfirm: async () => {
                            await archiveBook(bk.id);
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-900/50 dark:text-amber-300"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive गर्नुहोस्
                    </button>
                  </div>
                </div>
              );
            })}
            {classBooks.length === 0 && (
              <p className="col-span-full rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                यो Class मा अझै कुनै किताब छैन। माथि &quot;Add / Upload PDF Book&quot; मा क्लिक गरेर पहिलो किताब थप्नुहोस्।
              </p>
            )}
          </div>
        </section>
      )}

      {/* ==================== 4. COMPLETED CLASSES ARCHIVE ==================== */}
      {section === 'completed-classes' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              समाप्त / बन्द कक्षाहरू (Archived Classes History)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              बन्द गरिएका कक्षाका सबै किताब, PDF, नोट्स, क्विज नतिजा र प्रगति सुरक्षित रहन्छन्। अभिभावकले अनुमति नदिएसम्म विद्यार्थीले बन्द कक्षा खोल्न सक्ने छैनन्।
            </p>
          </div>

          {completedClassrooms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
              अझै कुनै कक्षा समाप्त/बन्द (Archive) भएको छैन। &quot;मेरो कक्षा प्रणाली&quot; बाट कुनै कक्षा बन्द वा अर्को कक्षामा Promote गर्दा यहाँ सुरक्षित देखिनेछ।
            </div>
          ) : (
            <div className="space-y-4">
              {completedClassrooms.map((cls) => {
                const summary = getClassroomProgressSummary(cls.id);
                const clsBooks = books.filter((b) => resolveItemClassroomId(b.classroomId) === cls.id);
                const displayName = normalizeClassLabelForUi(cls.name, cls.gradeNumber);
                const studentAllowed = Boolean(cls.allowStudentViewWhenArchived);
                return (
                  <div
                    key={cls.id}
                    className="rounded-2xl border border-emerald-200/80 bg-emerald-50/30 p-5 space-y-3 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            {displayName}
                          </h3>
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            बन्द / समाप्त कक्षा (Archived)
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              studentAllowed
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {studentAllowed ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                            {studentAllowed ? 'विद्यार्थी पहुँच: खुला' : 'विद्यार्थी पहुँच: बन्द'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                          सुरु: {new Date(cls.startedAt).toLocaleDateString()} · समाप्त:{' '}
                          {cls.completedAt ? new Date(cls.completedAt).toLocaleDateString() : '—'} ·{' '}
                          {cls.academicYear}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void setArchivedClassStudentAccess(cls.id, !studentAllowed)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            studentAllowed
                              ? 'border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {studentAllowed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {studentAllowed ? 'विद्यार्थी पहुँच बन्द गर्नुहोस्' : 'विद्यार्थीलाई हेर्ने अनुमति दिनुहोस्'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void restoreArchivedClassroom(cls.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          पुनः खोल्नुहोस् (Re-open)
                        </button>
                      </div>
                    </div>

                    {summary && (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 text-xs">
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-slate-500">Books</p>
                          <p className="font-mono-num font-bold">{summary.completedBooks}/{summary.totalBooks}</p>
                        </div>
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-slate-500">Chapters</p>
                          <p className="font-mono-num font-bold">{summary.completedChapters}/{summary.totalChapters}</p>
                        </div>
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-slate-500">Quiz Avg</p>
                          <p className="font-mono-num font-bold">{summary.avgQuizPercentage}% ({summary.quizCount})</p>
                        </div>
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-slate-500">Homework</p>
                          <p className="font-mono-num font-bold">{summary.completedHomework}/{summary.totalHomework}</p>
                        </div>
                        <div className="rounded-lg bg-white p-2.5 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <p className="text-slate-500">Stars</p>
                          <p className="font-mono-num font-bold text-amber-600">{summary.learningStars} ★</p>
                        </div>
                      </div>
                    )}

                    {clsBooks.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {clsBooks.map((bk) => (
                          <button
                            key={bk.id}
                            type="button"
                            onClick={() => openBookReader(bk.id, 1)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            {bk.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== 5. ARCHIVED BOOKS & SUBJECTS ==================== */}
      {section === 'archived-books' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Archive className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              Archived Books &amp; Subjects
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Archive गरिएका किताब र विषयहरू सुरक्षित छन् — तपाईंले जुनसुकै बेला एक क्लिकमा Restore गर्न सक्नुहुन्छ।
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Archived Books ({archivedBooks.length})
            </h3>
            {archivedBooks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
                कुनै पनि Archived Book छैन।
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {archivedBooks.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{bk.title}</p>
                      <p className="text-xs text-slate-500">
                        {bk.subjectName} · {bk.classLevel} · {bk.totalPages} Pages
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openBookReader(bk.id, 1)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => void restoreBook(bk.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" />
                        Restore
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {archivedSubjects.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Archived Subjects ({archivedSubjects.length})
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {archivedSubjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <span className="text-sm font-semibold">{sub.name}</span>
                    <button
                      type="button"
                      onClick={() => void restoreSubject(sub.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white"
                    >
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      Restore Subject
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================== PROMOTE STUDENT MODAL ==================== */}
      {promoteFromClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                विद्यार्थीलाई अर्को कक्षामा Promote गर्नुहोस्
              </h3>
              <button type="button" onClick={() => setPromoteFromClass(null)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <strong>{normalizeClassLabelForUi(promoteFromClass.name, promoteFromClass.gradeNumber)}</strong> समाप्त/बन्द (Archive) हुनेछ (कुनै डेटा Delete हुँदैन र नयाँ डुप्लिकेट विद्यार्थी प्रोफाइल बन्दैन) र तल छानिएको नयाँ कक्षा चालू हुनेछ।
            </p>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">अर्को कक्षा (कक्षा २ – कक्षा १०)</label>
                <select
                  value={promoteNextGrade}
                  onChange={(e) => setPromoteNextGrade(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {NEPALI_CLASS_NUMBERS.filter((n) => n >= 2).map((num) => (
                    <option key={num} value={num}>
                      {toNepaliClassLabel(num)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">नयाँ कक्षाको नाम (वैकल्पिक)</label>
                <input
                  type="text"
                  value={promoteNextName}
                  onChange={(e) => setPromoteNextName(e.target.value)}
                  placeholder={toNepaliClassLabel(promoteNextGrade)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">नयाँ शैक्षिक वर्ष (Academic Year)</label>
                <input
                  type="text"
                  value={promoteNextYear}
                  onChange={(e) => setPromoteNextYear(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPromoteFromClass(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const created = await promoteStudentToNewClass({
                    fromClassroomId: promoteFromClass.id,
                    nextGradeNumber: promoteNextGrade,
                    nextClassName: promoteNextName.trim() || undefined,
                    nextAcademicYear: promoteNextYear.trim() || '2084 BS',
                  });
                  setSelectedClassFilter(created.id);
                  setPromoteFromClass(null);
                }}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Promote &amp; Archive Old Class
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== EDIT BOOK MODAL ==================== */}
      {editingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={(e) => void handleSaveBookEdit(e)}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Edit Book Details</h3>
              <button type="button" onClick={() => setEditingBook(null)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Book Title *</label>
                <input
                  type="text"
                  required
                  value={bookTitleDraft}
                  onChange={(e) => setBookTitleDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Class</label>
                <select
                  value={bookClassDraft}
                  onChange={(e) => setBookClassDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {normalizeClassLabelForUi(c.name, c.gradeNumber)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Subject</label>
                <select
                  value={bookSubjectDraft}
                  onChange={(e) => setBookSubjectDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Author</label>
                <input
                  type="text"
                  value={bookAuthorDraft}
                  onChange={(e) => setBookAuthorDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Publisher</label>
                <input
                  type="text"
                  value={bookPublisherDraft}
                  onChange={(e) => setBookPublisherDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Language</label>
                <select
                  value={bookLangDraft}
                  onChange={(e) => setBookLangDraft(e.target.value as ContentLanguage)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {LANGUAGE_OPTIONS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Book Version</label>
                <input
                  type="text"
                  value={bookVersionDraft}
                  onChange={(e) => setBookVersionDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Default Reading Mode for Child</label>
                <select
                  value={bookReadModeDraft}
                  onChange={(e) => setBookReadModeDraft(e.target.value as 'digital_text' | 'original_pdf')}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="digital_text">Digital Text Reading View (Recommended when text extracted)</option>
                  <option value="original_pdf">Original PDF View</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Description</label>
                <textarea
                  rows={2}
                  value={bookDescDraft}
                  onChange={(e) => setBookDescDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            {bookEditErr && <p className="text-xs font-semibold text-rose-600">{bookEditErr}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== PARENT CONFIRMATION DIALOG ==================== */}
      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {confirmState.title}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {confirmState.message}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmState.onConfirm;
                  setConfirmState(null);
                  await fn();
                }}
                className={`rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                  confirmState.danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-700 hover:bg-blue-800'
                }`}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
