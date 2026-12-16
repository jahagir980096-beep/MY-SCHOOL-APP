import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { generateId } from '../lib/localDb';
import { useUnsavedCancelGuard } from '../hooks/useUnsavedCancelGuard';
import { useListFocusRestore } from '../hooks/useListFocusRestore';
import { CancelConfirmDialog } from './CancelConfirmDialog';
import type { Assignment } from '../types';

export const HomeworkView: React.FC = () => {
  const {
    user,
    effectiveRole,
    subjects,
    books,
    assignments,
    saveAssignment,
    deleteAssignment,
    logStudySession,
    preferredLanguage,
    showToast,
  } = useSchool();
  const isNe = preferredLanguage === 'ne';

  const isParent = effectiveRole === 'parent';
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'assigned' | 'submitted' | 'reviewed'>('all');

  const filtered = assignments.filter((a) =>
    statusFilter === 'all' ? true : a.status === statusFilter
  );

  const { containerRef, focusedId, registerItemRef, savePosition, handleKeyDown } =
    useListFocusRestore<Assignment>('homework_list', filtered, (a) => setSelectedAssignment(a));

  const handleDelete = async (id: string) => {
    await deleteAssignment(id);
    if (selectedAssignment?.id === id) setSelectedAssignment(null);
    showToast(isNe ? 'गृहकार्य हटाइयो।' : 'Homework assignment removed.');
  };

  if (selectedAssignment) {
    const fresh = assignments.find((a) => a.id === selectedAssignment.id) || selectedAssignment;
    return (
      <AssignmentDetail
        assignment={fresh}
        isParent={isParent}
        onSave={saveAssignment}
        onBack={() => setSelectedAssignment(null)}
        onSubmitted={async () => {
          await logStudySession({
            subjectId: fresh.subjectId,
            subjectName: fresh.subjectName,
            bookId: fresh.bookId,
            activityType: 'homework',
            durationMinutes: 10,
            summary: `Submitted homework: ${fresh.title}`,
          });
          showToast(isNe ? 'गृहकार्य बुझाइयो!' : 'Homework submitted!');
        }}
        onReviewed={() =>
          showToast(isNe ? 'गृहकार्य प्रतिक्रिया र ग्रेड सेभ भयो।' : 'Homework feedback and grade saved.')
        }
      />
    );
  }

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {isNe ? 'गृहकार्य र असाइनमेन्ट' : 'Homework & Assignments'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {assignments.filter((a) => a.status === 'assigned').length}{' '}
            {isNe ? 'बाँकी' : 'pending'} ·{' '}
            {assignments.filter((a) => a.status !== 'assigned').length}{' '}
            {isNe ? 'बुझाइएको / जाँचिएको' : 'submitted or reviewed'}
          </p>
        </div>

        {isParent && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {isNe ? 'नयाँ गृहकार्य बनाउनुहोस्' : 'Create Homework'}
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: isNe ? 'सबै' : 'All' },
            { id: 'assigned', label: isNe ? 'गर्न बाँकी' : 'To Do' },
            { id: 'submitted', label: isNe ? 'बुझाइएको' : 'Submitted' },
            { id: 'reviewed', label: isNe ? 'जाँचिएको' : 'Reviewed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              statusFilter === tab.id
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <ClipboardCheck className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {isNe ? 'अहिले कुनै गृहकार्य छैन' : 'No homework assignments here'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isParent
              ? isNe
                ? 'कुनै पनि किताब वा पाठसँग जोडिएको गृहकार्य सिर्जना गर्नुहोस्।'
                : 'Create a study assignment linked to any textbook or chapter.'
              : isNe
                ? 'सबै पूरा भइसक्यो! अभिभावकले थपेका नयाँ गृहकार्य यहाँ देखिनेछन्।'
                : 'All caught up! New assignments from your Parent will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((hw) => {
            const isFocused = focusedId === hw.id;
            return (
              <div
                key={hw.id}
                ref={registerItemRef(hw.id)}
                tabIndex={0}
                onKeyDown={(e) => handleKeyDown(e, hw.id)}
                onClick={() => {
                  savePosition(hw.id);
                  setSelectedAssignment(hw);
                }}
                className={`flex cursor-pointer flex-col gap-3 rounded-xl border bg-white p-5 transition-colors sm:flex-row sm:items-center sm:justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:bg-slate-900 ${
                  isFocused
                    ? 'border-blue-600 ring-2 ring-blue-600/20 dark:border-blue-500'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-blue-700 dark:text-blue-400">
                      {hw.subjectName}
                    </span>
                    {hw.bookTitle && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{hw.bookTitle}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <Calendar className="h-3 w-3" />
                      Due {hw.dueDate}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                    {hw.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {hw.description}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold capitalize ${
                      hw.status === 'reviewed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : hw.status === 'submitted'
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {hw.status === 'assigned' ? 'To Do' : hw.status}
                    {hw.grade ? ` (${hw.grade})` : ''}
                  </span>
                  {isParent && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDelete(hw.id);
                      }}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      aria-label="Delete assignment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createOpen && user && (
        <CreateHomeworkModal
          ownerId={user.uid}
          subjects={subjects}
          books={books}
          onSave={saveAssignment}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false);
            showToast('Homework assignment created.');
          }}
        />
      )}
    </div>
  );
};

const AssignmentDetail: React.FC<{
  assignment: Assignment;
  isParent: boolean;
  onSave: (a: Assignment) => Promise<void>;
  onBack: () => void;
  onSubmitted: () => Promise<void>;
  onReviewed: () => void;
}> = ({ assignment, isParent, onSave, onBack, onSubmitted, onReviewed }) => {
  const [submission, setSubmission] = useState(assignment.studentSubmission || '');
  const [feedback, setFeedback] = useState(assignment.parentFeedback || '');
  const [grade, setGrade] = useState(assignment.grade || 'A');
  const [saving, setSaving] = useState(false);

  const isDirty = isParent
    ? feedback !== (assignment.parentFeedback || '') || grade !== (assignment.grade || 'A')
    : submission !== (assignment.studentSubmission || '');

  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onBack,
    active: !saving,
  });

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission.trim()) return;
    setSaving(true);
    try {
      await onSave({
        ...assignment,
        status: 'submitted',
        studentSubmission: submission.trim().slice(0, 5900),
        updatedAt: Date.now(),
      });
      await onSubmitted();
      onBack();
    } finally {
      setSaving(false);
    }
  };

  const handleParentReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        ...assignment,
        status: 'reviewed',
        parentFeedback: feedback.trim().slice(0, 1450),
        grade: grade.trim().slice(0, 28),
        updatedAt: Date.now(),
      });
      onReviewed();
      onBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-5">
        <button
          type="button"
          onClick={requestCancel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Homework
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {assignment.subjectName}
                {assignment.bookTitle ? ` · ${assignment.bookTitle}` : ''} · Due {assignment.dueDate}
              </p>
              <h1 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                {assignment.title}
              </h1>
            </div>
            <span className="text-xs font-semibold capitalize text-slate-600 dark:text-slate-300">
              Status: {assignment.status}
            </span>
          </div>

          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {assignment.description}
          </p>

          {!isParent && assignment.status === 'assigned' && (
            <form onSubmit={(e) => void handleStudentSubmit(e)} className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Your Homework Answer
              </label>
              <textarea
                rows={6}
                required
                value={submission}
                onChange={(e) => setSubmission(e.target.value)}
                placeholder="Write your completed homework answers clearly here..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={requestCancel}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !submission.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {saving ? 'Submitting...' : 'Submit Homework'}
                </button>
              </div>
            </form>
          )}

          {assignment.studentSubmission && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Student Submission
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">
                {assignment.studentSubmission}
              </p>
            </div>
          )}

          {isParent && (
            <form onSubmit={(e) => void handleParentReview(e)} className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Parent Review &amp; Grade
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Grade
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {['A+', 'A', 'B+', 'B', 'C', 'Needs Practice'].map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Feedback Note
                  </label>
                  <input
                    type="text"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Great neat work! Remember to revise formulas on page 18."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {saving ? 'Saving...' : 'Mark Reviewed'}
                </button>
              </div>
            </form>
          )}

          {!isParent && assignment.status === 'reviewed' && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Parent Review · Grade: {assignment.grade || 'Reviewed'}
              </p>
              <p className="mt-1 text-sm text-emerald-900 dark:text-emerald-100">
                {assignment.parentFeedback || 'Great job completing your homework!'}
              </p>
            </div>
          )}
        </div>
      </div>

      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};

const CreateHomeworkModal: React.FC<{
  ownerId: string;
  subjects: { id: string; name: string }[];
  books: { id: string; title: string; subjectId: string }[];
  onSave: (a: Assignment) => Promise<void>;
  onClose: () => void;
  onCreated: () => void;
}> = ({ ownerId, subjects, books, onSave, onClose, onCreated }) => {
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [bookId, setBookId] = useState('');
  const [dueDate, setDueDate] = useState(tomorrow);
  const [saving, setSaving] = useState(false);

  const isDirty = Boolean(title.trim() || description.trim() || bookId);
  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
    active: !saving,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    const subj = subjects.find((s) => s.id === subjectId) || subjects[0];
    const book = books.find((b) => b.id === bookId);
    if (!subj) return;

    setSaving(true);
    const now = Date.now();
    try {
      await onSave({
        id: generateId('hw'),
        ownerId,
        title: title.trim().slice(0, 155),
        description: description.trim().slice(0, 1950),
        subjectId: subj.id,
        subjectName: subj.name.slice(0, 75),
        bookId: book?.id ?? '',
        bookTitle: (book?.title ?? '').slice(0, 155),
        chapterTitle: '',
        dueDate,
        status: 'assigned',
        studentSubmission: '',
        parentFeedback: '',
        grade: '',
        createdAt: now,
        updatedAt: now,
      });
      onCreated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Create Homework Assignment
            </h2>
            <button
              type="button"
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Assignment Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Chapter 2 Review Questions"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Due Date
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Linked Textbook (Optional)
              </label>
              <select
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">None</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Instructions
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Read pages 14–18 and write short answers to questions 1 through 5."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={requestCancel}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {saving ? 'Assigning...' : 'Assign Homework'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};
