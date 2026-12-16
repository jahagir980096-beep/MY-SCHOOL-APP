/**
 * MY SMART SCHOOL — Student Study PDF Report Studio Generator
 * Nepal CDC Grade 1 – Student Book & Study Edition
 *
 * Generates 10 dedicated Student Study Reports (NO School Management / Admin reports):
 *  1. My Learning Progress (मेरो सिकाइ प्रगति)
 *  2. Subject-wise Progress (विषयगत प्रगति)
 *  3. Completed Lessons (पूरा भएका पाठहरू)
 *  4. Study Notes (अध्ययन नोट र हाइलाइटहरू)
 *  5. Quiz Results (क्विज तथा परीक्षण नतिजा)
 *  6. Homework Practice Results (गृहकार्य अभ्यास नतिजा)
 *  7. Reading Progress (पढाइ प्रगति)
 *  8. Writing Practice Progress (लेखाइ अभ्यास प्रगति)
 *  9. Weekly Study Report (साप्ताहिक अध्ययन प्रतिवेदन)
 * 10. Monthly Study Report (मासिक अध्ययन प्रतिवेदन)
 *
 * Features:
 * - MY SMART SCHOOL Crest Logo
 * - Student Name, Class, Subject, Report Date, Nepali Date (BS) & English Date (AD)
 * - Full Nepali Devanagari (अक्षर, मात्रा, संयुक्त अक्षर) & English Unicode support
 * - Proper bordered tables, KPI summary cards, auto multi-page pagination, Page X of Y
 * - Exact A4 Portrait & A4 Landscape layout matching Print Preview 1:1
 */

import { buildImagePagesPdfBuffer, buildOfflinePdfBuffer } from './pdfGenerator';
import { getNepalDateSnapshot, toNepaliDigits } from './nepalDateUtils';
import { NEPAL_CDC_SUBJECTS, getCdcChaptersForSubject } from './nepalCdcGrade1Data';
import type {
  Assignment,
  Book,
  CdcLearningState,
  CdcSubjectId,
  CustomQaItem,
  ExamAttempt,
  ReadingProgress,
  StudentProfile,
  StudySession,
} from '../types';

export type ReportTypeId =
  | 'my_progress'
  | 'subject_progress'
  | 'completed_lessons'
  | 'study_notes'
  | 'quiz_results'
  | 'homework_results'
  | 'reading_progress'
  | 'writing_progress'
  | 'weekly'
  | 'monthly';

export type ReportOrientation = 'portrait' | 'landscape';

export interface ReportCatalogItem {
  id: ReportTypeId;
  titleEn: string;
  titleNe: string;
  description: string;
}

export const STUDENT_REPORT_CATALOG: ReportCatalogItem[] = [
  {
    id: 'my_progress',
    titleEn: 'My Learning Progress',
    titleNe: 'मेरो सिकाइ प्रगति',
    description: 'Complete Grade 1 study overview: completed lessons, stars, reading, writing & quiz average.',
  },
  {
    id: 'subject_progress',
    titleEn: 'Subject-wise Progress',
    titleNe: 'विषयगत प्रगति',
    description: 'Detailed comparison across नेपाली, English, गणित (Math), and हाम्रो सेरोफेरो.',
  },
  {
    id: 'completed_lessons',
    titleEn: 'Completed Lessons',
    titleNe: 'पूरा भएका पाठहरू',
    description: 'Chapter-by-chapter completion checklist for all official Nepal CDC Grade 1 books.',
  },
  {
    id: 'study_notes',
    titleEn: 'Study Notes',
    titleNe: 'अध्ययन नोट र हाइलाइटहरू',
    description: 'Saved textbook highlights, page bookmarks, personal study notes, and Q&A summaries.',
  },
  {
    id: 'quiz_results',
    titleEn: 'Quiz Results',
    titleNe: 'क्विज तथा परीक्षण नतिजा',
    description: 'All chapter quiz scores, practice exam percentages, stars earned, and revision tips.',
  },
  {
    id: 'homework_results',
    titleEn: 'Homework Practice Results',
    titleNe: 'गृहकार्य अभ्यास नतिजा',
    description: 'Assigned, submitted, and reviewed homework practice tasks with grades and feedback.',
  },
  {
    id: 'reading_progress',
    titleEn: 'Reading Progress',
    titleNe: 'पढाइ प्रगति',
    description: 'PDF textbook pages read, last page reached, bookmarks, and total reading minutes.',
  },
  {
    id: 'writing_progress',
    titleEn: 'Writing Practice Progress',
    titleNe: 'लेखाइ अभ्यास प्रगति',
    description: 'Nepali वर्णमाला and English A–Z tracing studio practice log and completion summary.',
  },
  {
    id: 'weekly',
    titleEn: 'Weekly Study Report',
    titleNe: 'साप्ताहिक अध्ययन प्रतिवेदन',
    description: 'Last 7 days study time, daily 60-minute plan alignment, and session consistency.',
  },
  {
    id: 'monthly',
    titleEn: 'Monthly Study Report',
    titleNe: 'मासिक अध्ययन प्रतिवेदन',
    description: '30-day learning milestone overview across all four Nepal CDC Grade 1 subjects.',
  },
];

// Backward-compatible alias
export const OFFICIAL_REPORT_CATALOG = STUDENT_REPORT_CATALOG;

export interface ReportMetric {
  label: string;
  value: string;
  sublabel?: string;
}

export interface ReportTableSection {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface ReportDocumentModel {
  reportType: ReportTypeId;
  reportTitleEn: string;
  reportTitleNe: string;
  schoolName: string;
  district: string;
  studentName: string;
  classLevel: string;
  subjectLabel: string;
  academicYear: string;
  nepaliDateBs: string;
  englishDateAd: string;
  orientation: ReportOrientation;
  metrics: ReportMetric[];
  sections: ReportTableSection[];
  remarks: string[];
}

export interface ReportBuildInput {
  reportType: ReportTypeId;
  orientation?: ReportOrientation;
  subjectFilter?: 'all' | CdcSubjectId;
  cdcState: CdcLearningState;
  activeStudent: StudentProfile | null;
  allStudents?: StudentProfile[];
  books: Book[];
  studySessions: StudySession[];
  examAttempts: ExamAttempt[];
  assignments: Assignment[];
  readingProgress: ReadingProgress[];
  customQa?: CustomQaItem[];
}

function formatDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildOfficialReportModel(input: ReportBuildInput): ReportDocumentModel {
  const {
    reportType,
    orientation = 'portrait',
    subjectFilter = 'all',
    cdcState,
    activeStudent,
    books,
    studySessions,
    examAttempts,
    assignments,
    readingProgress,
    customQa = [],
  } = input;

  const meta = STUDENT_REPORT_CATALOG.find((c) => c.id === reportType) || STUDENT_REPORT_CATALOG[0];
  const dateSnap = getNepalDateSnapshot();
  const settings = cdcState.nepalSettings;

  const schoolName = settings.schoolName || 'MY SMART SCHOOL — Nepal';
  const district = settings.district || 'Kathmandu, Nepal';
  const studentName = activeStudent?.name || 'कक्षा १ विद्यार्थी (Student)';
  const classLevel =
    activeStudent?.classLevel || `कक्षा ${toNepaliDigits(settings.gradeLevel)} (Grade ${settings.gradeLevel})`;
  const academicYear = `वि.सं. ${settings.academicYearBs} (${settings.academicYearAd})`;

  const selectedSubjects =
    subjectFilter === 'all'
      ? NEPAL_CDC_SUBJECTS
      : NEPAL_CDC_SUBJECTS.filter((s) => s.id === subjectFilter);
  const subjectLabel =
    subjectFilter === 'all'
      ? 'सबै विषय (नेपाली, English, गणित, हाम्रो सेरोफेरो)'
      : `${selectedSubjects[0]?.nameNe || subjectFilter} (${selectedSubjects[0]?.nameEn || ''})`;

  const totalStudyMinutes = studySessions.reduce((s, item) => s + (item.durationMinutes || 0), 0);
  const totalCdcChapters = selectedSubjects.reduce(
    (sum, s) => sum + getCdcChaptersForSubject(s.id).length,
    0
  );
  const completedCount = selectedSubjects.reduce((sum, s) => {
    const chs = getCdcChaptersForSubject(s.id);
    return sum + chs.filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
  }, 0);
  const overallCompletionPct =
    totalCdcChapters > 0 ? Math.round((completedCount / totalCdcChapters) * 100) : 0;

  const filteredAssessments =
    subjectFilter === 'all'
      ? cdcState.assessments
      : cdcState.assessments.filter((a) => a.subjectId === subjectFilter);

  const avgAssessmentPct =
    filteredAssessments.length > 0
      ? Math.round(
          filteredAssessments.reduce(
            (sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0),
            0
          ) / filteredAssessments.length
        )
      : 0;

  const metrics: ReportMetric[] = [];
  const sections: ReportTableSection[] = [];
  const remarks: string[] = [];

  if (reportType === 'my_progress') {
    metrics.push(
      {
        label: 'समग्र प्रगति (Progress)',
        value: `${overallCompletionPct}%`,
        sublabel: `${completedCount}/${totalCdcChapters} पाठ पूरा`,
      },
      {
        label: 'मेरो तारा (My Stars)',
        value: `${toNepaliDigits(cdcState.stars)} ★`,
        sublabel: `${cdcState.stars} Stars`,
      },
      {
        label: 'अक्षर लेखाइ (Writing)',
        value: `${cdcState.writingRecords.length}`,
        sublabel: 'लेखाइ अभ्यास',
      },
      {
        label: 'कुल अध्ययन समय',
        value: `${totalStudyMinutes} मि.`,
        sublabel: `${studySessions.length} अध्ययन सत्र`,
      }
    );

    sections.push({
      title: 'नेपाल CDC कक्षा १ विषयगत सारांश (Subject Summary)',
      headers: ['विषय (Subject)', 'पाठ्यपुस्तक', 'पूरा पाठ', 'प्रगति %', 'क्विज औसत'],
      rows: selectedSubjects.map((sub) => {
        const chs = getCdcChaptersForSubject(sub.id);
        const done = chs.filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
        const pct = chs.length > 0 ? Math.round((done / chs.length) * 100) : 0;
        const subAssess = cdcState.assessments.filter((a) => a.subjectId === sub.id);
        const avg =
          subAssess.length > 0
            ? `${Math.round(subAssess.reduce((s, a) => s + (a.total ? (a.score / a.total) * 100 : 0), 0) / subAssess.length)}%`
            : '—';
        return [sub.nameNe, sub.officialTextbook, `${done} / ${chs.length}`, `${pct}%`, avg];
      }),
    });

    remarks.push(
      `नेपाल सरकार, पाठ्यक्रम विकास केन्द्र (CDC) कक्षा ${toNepaliDigits(settings.gradeLevel)} अनुसार विद्यार्थीको सिकाइ प्रगति राम्रो छ।`,
      `दैनिक ६० मिनेटको सन्तुलित अध्ययन योजना (पढाइ, लेखाइ, अभ्यास र पुनरावलोकन) निरन्तरता दिन सुझाव दिइन्छ।`
    );
  } else if (reportType === 'subject_progress') {
    const plan = cdcState.dailyPlan;
    const totalGoal =
      plan.nepaliMinutes + plan.englishMinutes + plan.mathMinutes + plan.seroferoMinutes + plan.revisionMinutes;
    metrics.push(
      { label: 'विषय संख्या', value: String(selectedSubjects.length), sublabel: 'Nepal CDC Grade 1' },
      { label: 'पूरा भएका पाठ', value: `${completedCount}/${totalCdcChapters}`, sublabel: `${overallCompletionPct}% पूरा` },
      { label: 'औसत क्विज अङ्क', value: `${avgAssessmentPct}%`, sublabel: `${filteredAssessments.length} क्विज` },
      { label: 'दैनिक लक्ष्य', value: `${totalGoal} मि.`, sublabel: 'प्रति दिन' }
    );

    sections.push({
      title: 'चार मुख्य विषयहरूको विस्तृत तुलना (Detailed Subject-wise Progress)',
      headers: ['विषय (Subject)', 'पूरा पाठ', 'अक्षर लेखाइ', 'दैनिक लक्ष्य', 'क्विज औसत', 'अवस्था'],
      rows: selectedSubjects.map((sub) => {
        const chs = getCdcChaptersForSubject(sub.id);
        const done = chs.filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
        const writingCnt = cdcState.writingRecords.filter((w) => w.subjectId === sub.id).length;
        const goalMin =
          sub.id === 'nepali'
            ? plan.nepaliMinutes
            : sub.id === 'english'
              ? plan.englishMinutes
              : sub.id === 'math'
                ? plan.mathMinutes
                : plan.seroferoMinutes;
        const subAssess = cdcState.assessments.filter((a) => a.subjectId === sub.id);
        const avgNum =
          subAssess.length > 0
            ? Math.round(subAssess.reduce((s, a) => s + (a.total ? (a.score / a.total) * 100 : 0), 0) / subAssess.length)
            : null;
        const status =
          done === chs.length && chs.length > 0
            ? 'उत्कृष्ट (Complete)'
            : avgNum !== null && avgNum < 65
              ? 'पुनरावलोकन आवश्यक'
              : done > 0
                ? 'निरन्तर प्रगतिमा'
                : 'सुरु गर्न बाँकी';
        return [
          sub.nameNe,
          `${done}/${chs.length}`,
          `${writingCnt}`,
          `${goalMin} मि.`,
          avgNum !== null ? `${avgNum}%` : '—',
          status,
        ];
      }),
    });

    remarks.push('कमजोर वा बाँकी रहेका विषयमा दैनिक ५–१० मिनेट अतिरिक्त पुनरावलोकन गर्नुहोस्।');
  } else if (reportType === 'completed_lessons') {
    metrics.push(
      { label: 'पूरा भएका पाठ', value: String(completedCount), sublabel: 'Completed Lessons' },
      { label: 'बाँकी पाठहरू', value: String(Math.max(0, totalCdcChapters - completedCount)), sublabel: 'Remaining' },
      { label: 'समग्र प्रतिशत', value: `${overallCompletionPct}%`, sublabel: `कुल ${totalCdcChapters} पाठ` },
      { label: 'तारा पुरस्कार', value: `${cdcState.stars} ★`, sublabel: 'My Stars' }
    );

    const chapterRows: string[][] = [];
    for (const sub of selectedSubjects) {
      for (const ch of getCdcChaptersForSubject(sub.id)) {
        const isDone = cdcState.completedChapterIds.includes(ch.id);
        chapterRows.push([
          sub.nameNe,
          `पाठ ${ch.chapterNumber}`,
          ch.titleNe,
          ch.pageRange,
          isDone ? 'पूरा भयो (Completed)' : 'बाँकी (In Progress)',
        ]);
      }
    }

    sections.push({
      title: 'पाठगत सिकाइ विवरण (Chapter-by-Chapter Completion Checklist)',
      headers: ['विषय (Subject)', 'पाठ नं.', 'पाठ शीर्षक (Lesson Title)', 'पृष्ठ', 'अवस्था (Status)'],
      rows: chapterRows,
    });

    remarks.push('हरेक पाठ पूरा गरेपछि सानो क्विज र लेखाइ अभ्यास गर्दा सिकाइ दीर्घकालीन हुन्छ।');
  } else if (reportType === 'study_notes') {
    const allHighlights = readingProgress.flatMap((rp) =>
      (rp.highlights || []).map((hl) => ({
        bookTitle: rp.bookTitle,
        page: hl.page,
        text: hl.text,
        note: hl.note || '—',
        date: hl.createdAt ? hl.createdAt.slice(0, 10) : formatDateKey(Date.now()),
      }))
    );
    const allBookmarks = readingProgress.flatMap((rp) =>
      (rp.bookmarks || []).map((bm) => ({
        bookTitle: rp.bookTitle,
        page: bm.page,
        label: bm.label,
        date: bm.createdAt ? bm.createdAt.slice(0, 10) : formatDateKey(Date.now()),
      }))
    );

    metrics.push(
      { label: 'हाइलाइट र नोटहरू', value: String(allHighlights.length), sublabel: 'Study Notes' },
      { label: 'बुकमार्क पृष्ठ', value: String(allBookmarks.length), sublabel: 'Bookmarked Pages' },
      { label: 'सुरक्षित प्रश्नोत्तर', value: String(customQa.length), sublabel: 'Saved Q&A' },
      { label: 'किताब संख्या', value: String(books.length), sublabel: 'Digital Books' }
    );

    sections.push({
      title: 'पाठ्यपुस्तक हाइलाइट तथा अध्ययन नोटहरू (Textbook Highlights & Study Notes)',
      headers: ['किताब (Book)', 'पृष्ठ', 'हाइलाइट पाठ (Highlighted Text)', 'मेरो नोट (Note)'],
      rows:
        allHighlights.length > 0
          ? allHighlights.slice(0, 25).map((h) => [
              h.bookTitle,
              `P.${h.page}`,
              h.text.slice(0, 65),
              h.note.slice(0, 50),
            ])
          : [['PDF Reader बाट नोट थप्नुहोस्', '—', 'अहिलेसम्म हाइलाइट वा नोट सुरक्षित छैन', 'पढ्दा महत्त्वपूर्ण वाक्य हाइलाइट गर्नुहोस्']],
    });

    if (allBookmarks.length > 0) {
      sections.push({
        title: 'पृष्ठ बुकमार्क सूची (Saved Page Bookmarks)',
        headers: ['किताब (Book)', 'पृष्ठ नं.', 'शीर्षक (Label)', 'मिति'],
        rows: allBookmarks.slice(0, 15).map((b) => [b.bookTitle, `Page ${b.page}`, b.label, b.date]),
      });
    }

    if (customQa.length > 0) {
      sections.push({
        title: 'मेरो महत्त्वपूर्ण प्रश्नोत्तर नोटहरू (Saved Q&A Notes)',
        headers: ['किताब', 'पृष्ठ', 'प्रश्न (Question)', 'उत्तर (Answer)'],
        rows: customQa.slice(0, 15).map((qa) => [
          qa.bookTitle,
          `P.${qa.pageNumber}`,
          qa.question.slice(0, 55),
          qa.answer.slice(0, 65),
        ]),
      });
    }

    remarks.push('PDF किताब पढ्दा बनाएका सबै हाइलाइट, बुकमार्क र नोटहरू अफलाइन सुरक्षित रहन्छन्।');
  } else if (reportType === 'quiz_results') {
    const submitted = examAttempts.filter((e) => e.status === 'submitted');
    const allPct: number[] = [
      ...filteredAssessments.map((a) => (a.total > 0 ? Math.round((a.score / a.total) * 100) : 0)),
      ...submitted.map((e) => e.percentage),
    ];
    const avg = allPct.length > 0 ? Math.round(allPct.reduce((s, p) => s + p, 0) / allPct.length) : 0;
    const highest = allPct.length > 0 ? Math.max(...allPct) : 0;

    metrics.push(
      { label: 'कुल क्विज संख्या', value: String(allPct.length), sublabel: 'Quizzes & Tests' },
      { label: 'औसत अङ्क (Avg)', value: `${avg}%`, sublabel: 'Average Score' },
      { label: 'उच्चतम अङ्क (Best)', value: `${highest}%`, sublabel: 'Highest Score' },
      { label: 'तारा आर्जन', value: `${cdcState.stars} ★`, sublabel: 'Reward Stars' }
    );

    const rows: string[][] = [
      ...filteredAssessments.map((a) => {
        const pct = a.total > 0 ? Math.round((a.score / a.total) * 100) : 0;
        const remark = pct >= 85 ? 'उत्कृष्ट (Excellent)' : pct >= 65 ? 'राम्रो (Good)' : 'अभ्यास आवश्यक';
        return [a.dateKey, a.chapterTitle, `${a.score} / ${a.total}`, `${pct}%`, remark];
      }),
      ...submitted.map((e) => {
        const remark =
          e.percentage >= 85 ? 'उत्कृष्ट (Excellent)' : e.percentage >= 65 ? 'राम्रो (Good)' : 'अभ्यास आवश्यक';
        return [
          formatDateKey(e.createdAt),
          `${e.subjectName} — ${e.bookTitle || 'Practice Quiz'}`,
          `${e.correctCount} / ${e.questionCount}`,
          `${e.percentage}%`,
          remark,
        ];
      }),
    ];

    sections.push({
      title: 'क्विज तथा अभ्यास परीक्षण नतिजा तालिका (Quiz & Practice Results)',
      headers: ['मिति (Date)', 'पाठ / विषय', 'प्राप्ताङ्क', 'प्रतिशत', 'कैफियत (Remark)'],
      rows:
        rows.length > 0
          ? rows.slice(0, 30)
          : [['—', 'अहिलेसम्म क्विज पूरा भएको छैन', '0 / 0', '0%', 'Practice & Quiz बाट सुरु गर्नुहोस्']],
    });

    remarks.push(
      avg >= 75
        ? 'धेरै राम्रो नतिजा! कठिन पाठहरूको नियमित पुनरावलोकन जारी राख्नुहोस्।'
        : 'कम अङ्क आएका पाठहरू डिजिटल शिक्षकसँग सरल नेपालीमा फेरि अभ्यास गर्नुहोस्।'
    );
  } else if (reportType === 'homework_results') {
    const done = assignments.filter((a) => a.status !== 'assigned').length;
    const pending = assignments.length - done;
    const rate = assignments.length > 0 ? Math.round((done / assignments.length) * 100) : 100;

    metrics.push(
      { label: 'कुल गृहकार्य', value: String(assignments.length), sublabel: 'Total Tasks' },
      { label: 'पूरा भएको', value: String(done), sublabel: 'Completed' },
      { label: 'बाँकी गृहकार्य', value: String(pending), sublabel: 'Pending' },
      { label: 'पूर्णता दर', value: `${rate}%`, sublabel: 'Completion Rate' }
    );

    sections.push({
      title: 'गृहकार्य अभ्यास विवरण (Homework Practice Register)',
      headers: ['शीर्षक (Title)', 'विषय', 'म्याद (Due)', 'अवस्था (Status)', 'ग्रेड / टिप्पणी'],
      rows:
        assignments.length > 0
          ? assignments.map((a) => [
              a.title,
              a.subjectName,
              a.dueDate || '—',
              a.status === 'reviewed'
                ? 'जाँच पूरा (Reviewed)'
                : a.status === 'submitted'
                  ? 'बुझाइएको (Submitted)'
                  : 'बाँकी (Assigned)',
              a.grade || a.parentFeedback || '—',
            ])
          : [['अहिलेसम्म गृहकार्य थपिएको छैन', '—', '—', '—', 'Homework खण्डबाट थप्नुहोस्']],
    });

    remarks.push(
      pending === 0
        ? 'स्याबास! सबै गृहकार्य अभ्यास समयमै पूरा भएका छन्।'
        : `अहिले ${toNepaliDigits(pending)} वटा गृहकार्य बाँकी छन्—दैनिक समय निकालेर पूरा गर्नुहोस्।`
    );
  } else if (reportType === 'reading_progress') {
    const totalReadingMins = readingProgress.reduce((s, r) => s + (r.totalReadingMinutes || 0), 0);
    const totalBookmarks = readingProgress.reduce((s, r) => s + (r.bookmarks?.length || 0), 0);
    const totalHighlights = readingProgress.reduce((s, r) => s + (r.highlights?.length || 0), 0);

    metrics.push(
      { label: 'डिजिटल किताबहरू', value: String(books.length), sublabel: 'Uploaded PDFs' },
      { label: 'पढाइ गणना (CDC)', value: String(cdcState.readingCount), sublabel: 'Lessons Read' },
      { label: 'कुल पढाइ समय', value: `${totalReadingMins} मि.`, sublabel: 'PDF Reading Time' },
      { label: 'बुकमार्क / नोट', value: `${totalBookmarks} / ${totalHighlights}`, sublabel: 'Saved' }
    );

    sections.push({
      title: 'PDF पाठ्यपुस्तक पढाइ प्रगति (PDF Textbook Reading Progress)',
      headers: ['किताबको नाम (Textbook)', 'विषय', 'अन्तिम पृष्ठ', 'प्रगति %', 'पढाइ समय', 'बुकमार्क'],
      rows:
        readingProgress.length > 0
          ? readingProgress.map((rp) => {
              const pct = rp.totalPages > 0 ? Math.min(100, Math.round((rp.lastPage / rp.totalPages) * 100)) : 0;
              const matchedBook = books.find((b) => b.id === rp.bookId);
              return [
                rp.bookTitle,
                matchedBook?.subjectName || 'Textbook',
                `${rp.lastPage} / ${rp.totalPages}`,
                `${pct}%`,
                `${rp.totalReadingMinutes} मि.`,
                String(rp.bookmarks?.length || 0),
              ];
            })
          : books.length > 0
            ? books.map((b) => [b.title, b.subjectName, `1 / ${b.totalPages}`, '0%', '0 मि.', '0'])
            : [['PDF पाठ्यपुस्तक अपलोड गर्नुहोस्', 'कक्षा १', '—', '0%', '0 मि.', '0']],
    });

    remarks.push('हरेक दिन कम्तीमा १५ मिनेट ठूलो स्वरमा पाठ पढ्ने अभ्यासले उच्चारण र बुझाइ बलियो बनाउँछ।');
  } else if (reportType === 'writing_progress') {
    const filteredWriting =
      subjectFilter === 'all'
        ? cdcState.writingRecords
        : cdcState.writingRecords.filter((w) => w.subjectId === subjectFilter);
    const nepaliWriting = cdcState.writingRecords.filter((w) => w.subjectId === 'nepali').length;
    const englishWriting = cdcState.writingRecords.filter((w) => w.subjectId === 'english').length;
    const mathWriting = cdcState.writingRecords.filter((w) => w.subjectId === 'math').length;

    metrics.push(
      { label: 'जम्मा लेखाइ अभ्यास', value: String(filteredWriting.length), sublabel: 'Letters / Numbers' },
      { label: 'नेपाली वर्णमाला', value: String(nepaliWriting), sublabel: 'अ–ज्ञ अभ्यास' },
      { label: 'English A–Z', value: String(englishWriting), sublabel: 'Alphabet Tracing' },
      { label: 'गणित अङ्क लेखाइ', value: String(mathWriting), sublabel: 'Number Writing' }
    );

    sections.push({
      title: 'लेखाइ अभ्यास अभिलेख (Writing Canvas Practice Log)',
      headers: ['अक्षर / अङ्क', 'विवरण (Label)', 'विषय (Subject)', 'अभ्यास मिति'],
      rows:
        filteredWriting.length > 0
          ? filteredWriting.slice(0, 30).map((w) => [
              w.character,
              w.label,
              w.subjectId === 'nepali'
                ? 'नेपाली'
                : w.subjectId === 'english'
                  ? 'English'
                  : w.subjectId === 'math'
                    ? 'गणित'
                    : 'हाम्रो सेरोफेरो',
              formatDateKey(w.completedAt),
            ])
          : [['अ / A / १', 'अहिलेसम्म लेखाइ अभ्यास रेकर्ड छैन', 'Writing Canvas', 'आजबाट सुरु गर्नुहोस्']],
    });

    remarks.push('Writing Canvas मा नेपाली वर्णमाला र English A–Z थोप्लामा औँला वा माउसले दैनिक ५ मिनेट कोर्ने अभ्यास गर्नुहोस्।');
  } else if (reportType === 'weekly') {
    const dayRows: string[][] = [];
    let weeklyMinutes = 0;
    let activeDays = 0;
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400_000);
      const key = formatDateKey(dt.getTime());
      const daySessions = studySessions.filter((s) => s.dateKey === key);
      const mins = daySessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
      weeklyMinutes += mins;
      if (mins > 0) activeDays++;
      dayRows.push([
        key,
        dt.toLocaleDateString('en-US', { weekday: 'long' }),
        String(daySessions.length),
        `${mins} मिनेट`,
        mins >= 30 ? 'उत्कृष्ट' : mins > 0 ? 'राम्रो' : 'अध्ययन बाँकी',
      ]);
    }

    metrics.push(
      { label: 'साप्ताहिक समय', value: `${weeklyMinutes} मि.`, sublabel: 'Last 7 Days' },
      { label: 'सक्रिय दिन', value: `${activeDays} / 7`, sublabel: 'Study Days' },
      { label: 'दैनिक औसत', value: `${Math.round(weeklyMinutes / 7)} मि.`, sublabel: 'Daily Avg' },
      { label: 'तारा पुरस्कार', value: `${cdcState.stars} ★`, sublabel: 'My Stars' }
    );

    sections.push({
      title: 'पछिल्लो ७ दिनको दैनिक अध्ययन विवरण (Last 7 Days Study Log)',
      headers: ['मिति (Date)', 'बार (Day)', 'अध्ययन सत्र', 'कुल समय', 'अवस्था'],
      rows: dayRows,
    });

    remarks.push(
      activeDays >= 5
        ? 'धेरै राम्रो नियमितता! यो हप्ता अध्ययन समयतालिका उत्कृष्ट रह्यो।'
        : 'हरेक दिन कम्तीमा ३०–६० मिनेट नियमित अध्ययन गर्ने बानी बसाल्न प्रोत्साहन गर्नुहोस्।'
    );
  } else if (reportType === 'monthly') {
    const weekRows: string[][] = [];
    let monthTotal = 0;
    for (let w = 3; w >= 0; w--) {
      const endMs = Date.now() - w * 7 * 86400_000;
      const startMs = endMs - 6 * 86400_000;
      const startKey = formatDateKey(startMs);
      const endKey = formatDateKey(endMs);
      const sessions = studySessions.filter((s) => s.dateKey >= startKey && s.dateKey <= endKey);
      const mins = sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
      monthTotal += mins;
      weekRows.push([
        `हप्ता ${toNepaliDigits(4 - w)}`,
        `${startKey} — ${endKey}`,
        String(sessions.length),
        `${mins} मिनेट`,
      ]);
    }

    metrics.push(
      { label: '३० दिनको कुल समय', value: `${monthTotal} मि.`, sublabel: 'Monthly Study' },
      { label: 'पूरा पाठ (CDC)', value: `${completedCount}/${totalCdcChapters}`, sublabel: `${overallCompletionPct}%` },
      { label: 'क्विज औसत', value: `${avgAssessmentPct}%`, sublabel: `${filteredAssessments.length} क्विज` },
      { label: 'अक्षर लेखाइ', value: String(cdcState.writingRecords.length), sublabel: 'Writing Canvas' }
    );

    sections.push({
      title: 'मासिक साप्ताहिक अध्ययन सारांश (4-Week Monthly Breakdown)',
      headers: ['अवधि (Week)', 'मिति दायरा (Date Range)', 'अध्ययन सत्र', 'कुल समय'],
      rows: weekRows,
    });

    sections.push({
      title: 'विषयगत मासिक उपलब्धि (Monthly Subject Milestones)',
      headers: ['विषय (Subject)', 'पूरा पाठ', 'लेखाइ अभ्यास', 'प्रगति %'],
      rows: selectedSubjects.map((sub) => {
        const chs = getCdcChaptersForSubject(sub.id);
        const done = chs.filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
        const pct = chs.length > 0 ? Math.round((done / chs.length) * 100) : 0;
        const wCnt = cdcState.writingRecords.filter((w) => w.subjectId === sub.id).length;
        return [sub.nameNe, `${done}/${chs.length}`, String(wCnt), `${pct}%`];
      }),
    });

    remarks.push(`मासिक अध्ययन प्रतिवेदन (${academicYear}) — विद्यार्थीको निरन्तर सिकाइको लागि शुभकामना।`);
  }

  return {
    reportType,
    reportTitleEn: meta.titleEn,
    reportTitleNe: meta.titleNe,
    schoolName,
    district,
    studentName,
    classLevel,
    subjectLabel,
    academicYear,
    nepaliDateBs: dateSnap.bsFormattedNe,
    englishDateAd: dateSnap.adFormatted,
    orientation,
    metrics,
    sections,
    remarks,
  };
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Draws the MY SMART SCHOOL crest logo onto the A4 canvas header.
 */
function drawSchoolLogoOnCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  const r = size * 0.22;
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + size - r, y);
  ctx.quadraticCurveTo(x + size, y, x + size, y + r);
  ctx.lineTo(x + size, y + size - r);
  ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
  ctx.lineTo(x + r, y + size);
  ctx.quadraticCurveTo(x, y + size, x, y + size - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  const cx = x + size / 2;
  const cy = y + size * 0.44;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size * 0.2);
  ctx.lineTo(cx + size * 0.3, cy - size * 0.04);
  ctx.lineTo(cx, cy + size * 0.12);
  ctx.lineTo(cx - size * 0.3, cy - size * 0.04);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.fillRect(cx - size * 0.18, cy + size * 0.14, size * 0.36, size * 0.09);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - size * 0.22, cy + size * 0.28, size * 0.44, size * 0.06);
  ctx.restore();
}

/**
 * Renders ReportDocumentModel onto high-DPI A4 Canvas page(s) so Nepali Devanagari,
 * matras, conjuncts, tables, and logo render cleanly without glyph corruption,
 * then packs every page into a valid A4 PDF 1.4 binary.
 */
export async function renderReportToPdfBuffer(model: ReportDocumentModel): Promise<ArrayBuffer> {
  if (typeof document === 'undefined') {
    const pages = model.sections.map((sec) => {
      const tableText = [
        sec.headers.join(' | '),
        '-'.repeat(60),
        ...sec.rows.map((r) => r.join(' | ')),
      ].join('\n');
      return {
        header: `MY SMART SCHOOL | ${model.nepaliDateBs} (${model.englishDateAd})`,
        heading: `${model.reportTitleEn} - ${sec.title}`,
        body: `Student: ${model.studentName}\nClass: ${model.classLevel}\nSubject: ${model.subjectLabel}\nAcademic Year: ${model.academicYear}\n\n${tableText}\n\n${model.remarks.join('\n')}`,
      };
    });

    return buildOfflinePdfBuffer({
      bookTitle: `${model.reportTitleEn} (${model.reportTitleNe})`,
      subjectName: model.subjectLabel,
      classLevel: model.classLevel,
      orientation: model.orientation,
      pages:
        pages.length > 0
          ? pages
          : [
              {
                header: `MY SMART SCHOOL | ${model.englishDateAd}`,
                heading: model.reportTitleEn,
                body: `Student: ${model.studentName}\nClass: ${model.classLevel}\nSubject: ${model.subjectLabel}`,
              },
            ],
    });
  }

  if (typeof document.fonts?.ready !== 'undefined') {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with system Devanagari font
    }
  }

  const isLandscape = model.orientation === 'landscape';
  const W = isLandscape ? 1684 : 1190;
  const H = isLandscape ? 1190 : 1684;
  const M = 68;
  const CONTENT_W = W - M * 2;
  const FOOTER_Y = H - 64;
  const FONT_FAMILY = "'Noto Sans Devanagari', 'Plus Jakarta Sans', 'Segoe UI', sans-serif";

  const canvases: HTMLCanvasElement[] = [];

  const createNewPageCanvas = (
    pageIndex: number
  ): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; startY: number } => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(M - 16, M - 16, CONTENT_W + 32, H - (M - 16) * 2);

    ctx.fillStyle = '#eff6ff';
    ctx.fillRect(M, M, CONTENT_W, 114);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(M, M + 114, CONTENT_W, 4);

    drawSchoolLogoOnCanvas(ctx, M + 18, M + 17, 80);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = `700 28px ${FONT_FAMILY}`;
    ctx.fillText('MY SMART SCHOOL', M + 116, M + 46);

    ctx.fillStyle = '#334155';
    ctx.font = `600 17px ${FONT_FAMILY}`;
    ctx.fillText(`Nepal CDC Student Study Report · ${model.district}`, M + 116, M + 74);

    ctx.fillStyle = '#1d4ed8';
    ctx.font = `700 18px ${FONT_FAMILY}`;
    ctx.fillText(`${model.reportTitleNe} (${model.reportTitleEn})`, M + 116, M + 102);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 16px ${FONT_FAMILY}`;
    ctx.fillText(`नेपाली मिति: ${model.nepaliDateBs}`, M + CONTENT_W - 18, M + 44);
    ctx.fillStyle = '#475569';
    ctx.font = `500 15px ${FONT_FAMILY}`;
    ctx.fillText(`English Date: ${model.englishDateAd}`, M + CONTENT_W - 18, M + 70);
    ctx.fillText(`शैक्षिक वर्ष: ${model.academicYear}`, M + CONTENT_W - 18, M + 96);
    ctx.textAlign = 'left';

    let y = M + 142;

    if (pageIndex === 0) {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.fillRect(M, y, CONTENT_W, 74);
      ctx.strokeRect(M, y, CONTENT_W, 74);

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 17px ${FONT_FAMILY}`;
      ctx.fillText(`विद्यार्थी (Student): ${model.studentName}`, M + 18, y + 30);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1d4ed8';
      ctx.font = `700 17px ${FONT_FAMILY}`;
      ctx.fillText(`कक्षा (Class): ${model.classLevel}`, M + CONTENT_W - 18, y + 30);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#475569';
      ctx.font = `600 15px ${FONT_FAMILY}`;
      ctx.fillText(`विषय (Subject): ${model.subjectLabel}`, M + 18, y + 58, CONTENT_W - 36);

      y += 92;

      if (model.metrics.length > 0) {
        const gap = 16;
        const cardW = (CONTENT_W - gap * (model.metrics.length - 1)) / model.metrics.length;
        model.metrics.forEach((m, idx) => {
          const cx = M + idx * (cardW + gap);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#bfdbfe';
          ctx.lineWidth = 1.5;
          ctx.fillRect(cx, y, cardW, 88);
          ctx.strokeRect(cx, y, cardW, 88);

          ctx.fillStyle = '#475569';
          ctx.font = `600 14px ${FONT_FAMILY}`;
          ctx.fillText(m.label.slice(0, 26), cx + 14, y + 26, cardW - 24);

          ctx.fillStyle = '#1e3a8a';
          ctx.font = `700 26px ${FONT_FAMILY}`;
          ctx.fillText(m.value, cx + 14, y + 58, cardW - 24);

          if (m.sublabel) {
            ctx.fillStyle = '#64748b';
            ctx.font = `500 13px ${FONT_FAMILY}`;
            ctx.fillText(m.sublabel, cx + 14, y + 78, cardW - 24);
          }
        });
        y += 110;
      }
    }

    canvases.push(canvas);
    return { canvas, ctx, startY: y };
  };

  let current = createNewPageCanvas(0);
  let y = current.startY;

  const ensureSpace = (needed: number) => {
    if (y + needed > FOOTER_Y - 24) {
      current = createNewPageCanvas(canvases.length);
      y = current.startY;
    }
  };

  for (const section of model.sections) {
    ensureSpace(110);

    current.ctx.fillStyle = '#0f172a';
    current.ctx.font = `700 19px ${FONT_FAMILY}`;
    current.ctx.fillText(section.title, M, y + 22);
    y += 36;

    const colCount = Math.max(1, section.headers.length);
    const colW = CONTENT_W / colCount;
    const headerH = 42;

    const drawTableHeader = () => {
      current.ctx.fillStyle = '#1e40af';
      current.ctx.fillRect(M, y, CONTENT_W, headerH);
      current.ctx.fillStyle = '#ffffff';
      current.ctx.font = `700 15px ${FONT_FAMILY}`;
      section.headers.forEach((hdr, ci) => {
        current.ctx.fillText(hdr, M + ci * colW + 10, y + 27, colW - 18);
      });
      y += headerH;
    };

    drawTableHeader();

    section.rows.forEach((row, rIdx) => {
      const rowH = 38;
      if (y + rowH > FOOTER_Y - 24) {
        current = createNewPageCanvas(canvases.length);
        y = current.startY;
        drawTableHeader();
      }

      current.ctx.fillStyle = rIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
      current.ctx.fillRect(M, y, CONTENT_W, rowH);
      current.ctx.strokeStyle = '#e2e8f0';
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(M, y, CONTENT_W, rowH);

      current.ctx.fillStyle = '#1e293b';
      current.ctx.font = `500 14.5px ${FONT_FAMILY}`;
      row.forEach((cell, ci) => {
        if (ci > 0) {
          current.ctx.beginPath();
          current.ctx.moveTo(M + ci * colW, y);
          current.ctx.lineTo(M + ci * colW, y + rowH);
          current.ctx.stroke();
        }
        current.ctx.fillText(String(cell || ''), M + ci * colW + 10, y + 25, colW - 18);
      });

      y += rowH;
    });

    y += 28;
  }

  if (model.remarks.length > 0) {
    ensureSpace(150);
    current.ctx.fillStyle = '#f0fdf4';
    current.ctx.strokeStyle = '#bbf7d0';
    current.ctx.lineWidth = 1.5;
    const boxH = 44 + model.remarks.length * 28;
    current.ctx.fillRect(M, y, CONTENT_W, boxH);
    current.ctx.strokeRect(M, y, CONTENT_W, boxH);

    current.ctx.fillStyle = '#166534';
    current.ctx.font = `700 16px ${FONT_FAMILY}`;
    current.ctx.fillText('अध्ययन सुझाव र टिप्पणी (Study Guidance & Remarks):', M + 16, y + 28);

    current.ctx.fillStyle = '#1e293b';
    current.ctx.font = `500 15px ${FONT_FAMILY}`;
    let ry = y + 54;
    for (const rem of model.remarks) {
      const wrapped = wrapCanvasText(current.ctx, `• ${rem}`, CONTENT_W - 32);
      for (const line of wrapped.slice(0, 2)) {
        current.ctx.fillText(line, M + 16, ry);
        ry += 24;
      }
    }
    y += boxH + 40;
  }

  // Personal Study Sign-off (Student & Parent only — NO School Management / Principal)
  ensureSpace(70);
  const sigY = Math.min(FOOTER_Y - 36, Math.max(y + 20, FOOTER_Y - 80));
  current.ctx.strokeStyle = '#64748b';
  current.ctx.lineWidth = 1.2;
  const sigW = 240;
  [M + 60, M + CONTENT_W - sigW - 60].forEach((sx, idx) => {
    current.ctx.beginPath();
    current.ctx.moveTo(sx, sigY);
    current.ctx.lineTo(sx + sigW, sigY);
    current.ctx.stroke();
    current.ctx.fillStyle = '#475569';
    current.ctx.font = `600 14px ${FONT_FAMILY}`;
    const label = idx === 0 ? 'विद्यार्थी (Student)' : 'अभिभावक (Parent)';
    current.ctx.textAlign = 'center';
    current.ctx.fillText(label, sx + sigW / 2, sigY + 22);
    current.ctx.textAlign = 'left';
  });

  const totalPages = canvases.length;
  canvases.forEach((canvas, idx) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(M, FOOTER_Y - 12);
    ctx.lineTo(M + CONTENT_W, FOOTER_Y - 12);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = `600 14px ${FONT_FAMILY}`;
    ctx.fillText('MY SMART SCHOOL · Nepal CDC Student Study Report', M, FOOTER_Y + 10);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1e3a8a';
    ctx.font = `700 14px ${FONT_FAMILY}`;
    ctx.fillText(
      `Page ${idx + 1} of ${totalPages} (पृष्ठ ${toNepaliDigits(idx + 1)} / ${toNepaliDigits(totalPages)})`,
      M + CONTENT_W,
      FOOTER_Y + 10
    );
    ctx.textAlign = 'left';
  });

  const imagePages = canvases.map((canvas) => ({
    jpegBytes: dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.94)),
    widthPx: canvas.width,
    heightPx: canvas.height,
    orientation: model.orientation,
  }));

  return buildImagePagesPdfBuffer({
    title: `${model.reportTitleEn} - ${model.studentName}`,
    author: 'MY SMART SCHOOL',
    subject: `${model.reportTitleNe} (${model.academicYear})`,
    pages: imagePages,
  });
}

export async function downloadOfficialReportPdf(model: ReportDocumentModel): Promise<void> {
  const buf = await renderReportToPdfBuffer(model);
  const blob = new Blob([buf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const safeSlug = `${model.reportType}_${model.studentName}`
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 60);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MY_SMART_SCHOOL_${safeSlug}_${model.orientation}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
