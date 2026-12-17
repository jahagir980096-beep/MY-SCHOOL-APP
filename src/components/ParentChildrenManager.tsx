import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { extractGradeFromStudent, useSchool } from '../context/SchoolContext';
import {
  DEFAULT_GRADE1_CLASSROOM_ID,
  NEPALI_CLASS_NUMBERS,
  resolveItemClassroomId,
  toNepaliClassLabel,
} from '../lib/classroomLogic';
import { sanitizeChildLoginId } from '../firebase';
import type { StudentProfile } from '../types';

const AVATAR_STYLES: Record<string, string> = {
  emerald: 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]',
  teal: 'bg-teal-600 text-white dark:bg-teal-300 dark:text-teal-950',
  amber: 'bg-amber-600 text-white dark:bg-amber-300 dark:text-amber-950',
  sky: 'bg-sky-600 text-white dark:bg-sky-300 dark:text-sky-950',
  rose: 'bg-rose-600 text-white dark:bg-rose-300 dark:text-rose-950',
  indigo: 'bg-indigo-600 text-white dark:bg-indigo-300 dark:text-indigo-950',
};

interface ParentChildrenManagerProps {
  externalOpenCreate?: boolean;
  onExternalCreateHandled?: () => void;
}

export const ParentChildrenManager: React.FC<ParentChildrenManagerProps> = ({
  externalOpenCreate,
  onExternalCreateHandled,
}) => {
  const {
    studentProfiles,
    activeStudent,
    classrooms,
    books,
    preferredLanguage,
    createChildAccount,
    updateChildAccount,
    deleteChildAccount,
    switchActiveStudentAsParent,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';

  const [formOpen, setFormOpen] = useState<boolean>(studentProfiles.length === 0);
  const [editingChild, setEditingChild] = useState<StudentProfile | null>(null);
  const [name, setName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [loginIdTouched, setLoginIdTouched] = useState(false);
  const [gradeNumber, setGradeNumber] = useState<number>(1);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(45);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  React.useEffect(() => {
    if (externalOpenCreate) {
      openCreateForm();
      onExternalCreateHandled?.();
    }
  }, [externalOpenCreate, onExternalCreateHandled]);

  const openCreateForm = () => {
    setEditingChild(null);
    setName('');
    setLoginId('');
    setLoginIdTouched(false);
    setGradeNumber(1);
    setPassword('');
    setConfirmPassword('');
    setDailyGoalMinutes(45);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (child: StudentProfile) => {
    setEditingChild(child);
    setName(child.name);
    setLoginId(child.loginId || sanitizeChildLoginId(child.name, 'child'));
    setLoginIdTouched(true);
    setGradeNumber(extractGradeFromStudent(child));
    setPassword('');
    setConfirmPassword('');
    setDailyGoalMinutes(child.dailyGoalMinutes || 45);
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingChild(null);
    setFormError(null);
    setPassword('');
    setConfirmPassword('');
  };

  // Count how many active books belong to each grade so Parent immediately sees each child's isolated library count
  const bookCountByGrade = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const book of books) {
      if (book.status === 'archived') continue;
      const clsId = resolveItemClassroomId(book.classroomId);
      const cls = classrooms.find((c) => c.id === clsId);
      const g = cls?.gradeNumber || (clsId === DEFAULT_GRADE1_CLASSROOM_ID ? 1 : 0);
      if (g >= 1 && g <= 10) {
        counts[g] = (counts[g] || 0) + 1;
      }
    }
    return counts;
  }, [books, classrooms]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setFormError(
        isNe
          ? 'कृपया बच्चाको पूरा नाम (कम्तीमा २ अक्षर) लेख्नुहोस्।'
          : 'Please enter the child’s name (at least 2 characters).'
      );
      return;
    }

    const cleanPass = password.trim();
    if (!editingChild) {
      if (cleanPass.length < 4) {
        setFormError(
          isNe
            ? 'कृपया यस बच्चाको लागि कम्तीमा ४ अक्षर वा अङ्कको अलग पासवर्ड राख्नुहोस्।'
            : 'Please set an individual password (at least 4 characters) for this child.'
        );
        return;
      }
      if (cleanPass !== confirmPassword.trim()) {
        setFormError(
          isNe
            ? 'दुवै पासवर्ड मिलेनन्। कृपया एकै पासवर्ड लेख्नुहोस्।'
            : 'Both password fields must match.'
        );
        return;
      }
    } else if (cleanPass) {
      if (cleanPass.length < 4) {
        setFormError(
          isNe
            ? 'नयाँ पासवर्ड कम्तीमा ४ अक्षर वा अङ्कको हुनुपर्छ।'
            : 'New password must be at least 4 characters.'
        );
        return;
      }
      if (cleanPass !== confirmPassword.trim()) {
        setFormError(
          isNe
            ? 'दुवै नयाँ पासवर्ड मिलेनन्।'
            : 'Both new password fields must match.'
        );
        return;
      }
    }

    setSaving(true);
    try {
      const res = editingChild
        ? await updateChildAccount(editingChild.id, {
            name: cleanName,
            loginId: loginId.trim() || undefined,
            gradeNumber,
            newPassword: cleanPass || undefined,
            dailyGoalMinutes,
          })
        : await createChildAccount({
            name: cleanName,
            loginId: loginId.trim() || undefined,
            gradeNumber,
            password: cleanPass,
            dailyGoalMinutes,
          });

      if (!res.ok) {
        setFormError(res.error || 'सेभ गर्न सकिएन।');
      } else {
        closeForm();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (childId: string) => {
    setDeletingId(childId);
    try {
      await deleteChildAccount(childId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#7DD6C9]">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#171D1C] dark:text-white">
              {isNe
                ? 'बच्चाहरूको ID, कक्षा र अलग पासवर्ड व्यवस्थापन'
                : 'Children IDs, Classes & Individual Passwords'}
            </h2>
            <p className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
              {isNe
                ? 'हरेक बच्चाको लागि अलग ID, कक्षा (१–१०) र अलग पासवर्ड बनाउनुहोस्। हरेक बच्चाले केवल आफ्नो कक्षाको किताब मात्र देख्नेछ।'
                : 'Create separate IDs, classes (1–10) & individual passwords for each child. Each child only sees textbooks for their own class.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#005F56] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
        >
          <UserPlus className="h-4 w-4" />
          <span>{isNe ? 'नयाँ बच्चाको ID बनाउनुहोस्' : 'Create New Child ID'}</span>
        </button>
      </div>

      {/* Create / Edit Child Form */}
      {formOpen && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          autoComplete="off"
          className="rounded-2xl border border-[#005F56]/30 bg-[#F6FAF8] p-4 sm:p-5 space-y-4 dark:border-[#7DD6C9]/30 dark:bg-[#171D1C]"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#005F56] dark:text-[#7DD6C9] flex items-center gap-2">
              {editingChild ? <Edit3 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>
                {editingChild
                  ? isNe
                    ? `"${editingChild.name}" को ID सम्पादन गर्नुहोस्`
                    : `Edit Child ID: ${editingChild.name}`
                  : isNe
                    ? 'नयाँ बच्चाको ID र कक्षा बनाउनुहोस्'
                    : 'Create New Child ID & Class'}
              </span>
            </h3>
            {studentProfiles.length > 0 && (
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-1.5 text-[#6E7977] hover:bg-[#EBEFED] dark:hover:bg-[#262B2A]"
                aria-label="Close form"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#171D1C] dark:text-[#DFE3E1]">
                {isNe ? 'बच्चाको नाम (Child Name) *' : 'Child Name *'}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!loginIdTouched && !editingChild) {
                    const auto = val
                      .trim()
                      .toLowerCase()
                      .replace(/\s+/g, '_')
                      .replace(/[^a-z0-9_.-]/g, '')
                      .slice(0, 30);
                    setLoginId(auto);
                  }
                }}
                placeholder={isNe ? 'बच्चाको पूरा नाम लेख्नुहोस्' : 'Enter child full name'}
                className="w-full min-h-[42px] rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#171D1C] dark:text-[#DFE3E1]">
                {isNe ? 'बच्चा ID (Login ID)' : 'Login ID (English letters/numbers)'}
              </label>
              <input
                type="text"
                maxLength={40}
                value={loginId}
                onChange={(e) => {
                  setLoginIdTouched(true);
                  setLoginId(e.target.value);
                }}
                placeholder={isNe ? 'child_id (स्वतः बन्छ)' : 'child_id (auto-generated)'}
                className="w-full min-h-[42px] rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 font-mono-num text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#171D1C] dark:text-[#DFE3E1]">
                {isNe ? 'कक्षा छान्नुहोस् (Class 1–10) *' : 'Assigned Class (1–10) *'}
              </label>
              <select
                value={gradeNumber}
                onChange={(e) => setGradeNumber(Number(e.target.value))}
                className="w-full min-h-[42px] rounded-xl border border-[#BDC9C6] bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
              >
                {NEPALI_CLASS_NUMBERS.map((num) => (
                  <option key={num} value={num}>
                    {toNepaliClassLabel(num)} ({bookCountByGrade[num] || 0}{' '}
                    {isNe ? 'किताब तयार' : 'books'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#171D1C] dark:text-[#DFE3E1]">
                {editingChild
                  ? isNe
                    ? 'नयाँ पासवर्ड (बदल्नुपरेमा मात्र)'
                    : 'New Password (optional)'
                  : isNe
                    ? 'यस बच्चाको अलग पासवर्ड *'
                    : 'Individual Password *'}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required={!editingChild}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isNe ? 'कम्तीमा ४ अक्षर वा अङ्क' : 'Min 4 chars/digits'}
                  className="w-full min-h-[42px] rounded-xl border border-[#BDC9C6] bg-white py-2 pl-9 pr-9 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E7977]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#171D1C] dark:text-[#DFE3E1]">
                {isNe ? 'पासवर्ड पुष्टि (Confirm)' : 'Confirm Password'}
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                required={!editingChild || password.length > 0}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={isNe ? 'फेरि त्यही पासवर्ड लेख्नुहोस्' : 'Re-enter password'}
                className="w-full min-h-[42px] rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#171D1C] dark:text-[#DFE3E1]">
                {isNe ? 'दैनिक पढाइ लक्ष्य (मिनेट)' : 'Daily Goal (minutes)'}
              </label>
              <input
                type="number"
                min={10}
                max={300}
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value) || 45)}
                className="w-full min-h-[42px] rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 font-mono-num text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
              />
            </div>
          </div>

          <p className="text-[11px] text-[#45645F] dark:text-[#ABCDC7]">
            <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#005F56] dark:text-[#7DD6C9]" />
            {isNe
              ? `यो बच्चा (${toNepaliClassLabel(gradeNumber)}) लगइन हुँदा केवल ${toNepaliClassLabel(gradeNumber)} का किताबहरू मात्र खुल्नेछन् र अर्को पटक यही बच्चा स्वतः लगइन रहनेछ।`
              : `When this child logs in, only ${toNepaliClassLabel(gradeNumber)} textbooks will be shown and their session will auto-resume.`}
          </p>

          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {studentProfiles.length > 0 && (
              <button
                type="button"
                onClick={closeForm}
                className="min-h-[40px] rounded-xl border border-[#BDC9C6] bg-white px-4 py-2 text-xs font-semibold text-[#3E4947] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]"
              >
                {isNe ? 'रद्द गर्नुहोस्' : 'Cancel'}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#004A43] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              <span>
                {editingChild
                  ? isNe
                    ? 'बदलाव सेभ गर्नुहोस्'
                    : 'Save Changes'
                  : isNe
                    ? 'बच्चाको ID तयार गर्नुहोस्'
                    : 'Create Child ID'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* List of Parent-Created Child IDs */}
      {studentProfiles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#BDC9C6] bg-[#F6FAF8] p-6 text-center text-sm text-[#45645F] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-[#ABCDC7]">
          {isNe
            ? 'अहिलेसम्म कुनै बच्चाको ID बनाइएको छैन। माथिको फारम भरेर पहिलो बच्चाको ID, कक्षा र पासवर्ड तयार गर्नुहोस्।'
            : 'No Child IDs yet. Use the form above to create your first child’s ID, assigned class, and individual password.'}
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {studentProfiles.map((child) => {
            const grade = extractGradeFromStudent(child);
            const isActive = activeStudent?.id === child.id;
            const gradeBookCount = bookCountByGrade[grade] || 0;
            const avatarCls =
              AVATAR_STYLES[child.avatarColor || 'emerald'] || AVATAR_STYLES.emerald;

            return (
              <div
                key={child.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  isActive
                    ? 'border-[#005F56] bg-[#C7EAE3]/25 dark:border-[#7DD6C9] dark:bg-[#2F4F4A]/35'
                    : 'border-[#BDC9C6]/80 bg-white/80 dark:border-[#3E4947] dark:bg-[#1C2120]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-base font-bold ${avatarCls}`}
                    >
                      {child.name.trim().charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-display text-base font-bold text-[#171D1C] dark:text-white">
                          {child.name}
                        </p>
                        {isActive && (
                          <span className="shrink-0 rounded-md bg-[#005F56] px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
                            {isNe ? 'सक्रिय' : 'Active'}
                          </span>
                        )}
                      </div>
                      <p className="truncate font-mono-num text-xs text-[#45645F] dark:text-[#ABCDC7]">
                        ID: @{child.loginId || sanitizeChildLoginId(child.name, 'child')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#F1F4F2] px-2.5 py-2 font-semibold text-[#005F56] dark:bg-[#262B2A] dark:text-[#7DD6C9]">
                    <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{toNepaliClassLabel(grade)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#F1F4F2] px-2.5 py-2 font-semibold text-[#3E4947] dark:bg-[#262B2A] dark:text-[#DFE3E1]">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#844229] dark:text-[#FFB59C]" />
                    <span className="truncate font-mono-num">
                      {gradeBookCount} {isNe ? 'किताब' : 'Books'}
                    </span>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-[#45645F] dark:text-[#ABCDC7]">
                  <span className="inline-flex items-center gap-1">
                    <KeyRound className="h-3 w-3" />
                    {child.passcodeHash
                      ? isNe
                        ? 'अलग पासवर्ड सुरक्षित छ'
                        : 'Individual Password Protected'
                      : isNe
                        ? 'पासवर्ड सेट गरिएको छैन (सम्पादन गर्नुहोस्)'
                        : 'No password yet (click Edit)'}
                  </span>
                  <span className="font-mono-num">{child.dailyGoalMinutes || 45}m/day</span>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#BDC9C6]/50 pt-3 dark:border-[#3E4947]">
                  <button
                    type="button"
                    onClick={() => void switchActiveStudentAsParent(child.id, true)}
                    className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#005F56] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{isNe ? 'पढाइ खोल्नुहोस्' : 'Open Study'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditForm(child)}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#171D1C] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#262B2A] dark:text-[#DFE3E1]"
                    title={isNe ? 'सम्पादन / पासवर्ड बदल्नुहोस्' : 'Edit / Change Password'}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{isNe ? 'सम्पादन' : 'Edit'}</span>
                  </button>
                  {confirmDeleteId === child.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={deletingId === child.id}
                        onClick={() => void handleConfirmDelete(child.id)}
                        className="min-h-[36px] rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {deletingId === child.id ? '...' : isNe ? 'हटाउनुहोस्' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] rounded-xl border border-[#BDC9C6] px-2 py-1.5 text-xs font-semibold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
                      >
                        {isNe ? 'होइन' : 'No'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(child.id)}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
                      title={isNe ? 'बच्चा ID हटाउनुहोस्' : 'Delete Child ID'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
