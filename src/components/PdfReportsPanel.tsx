import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  STUDENT_REPORT_CATALOG,
  buildOfficialReportModel,
  downloadOfficialReportPdf,
  type ReportOrientation,
  type ReportTypeId,
} from '../lib/pdfReportGenerator';
import { NEPAL_CDC_SUBJECTS } from '../lib/nepalCdcGrade1Data';
import { toNepaliDigits } from '../lib/nepalDateUtils';
import type { CdcSubjectId } from '../types';

export const PdfReportsPanel: React.FC = () => {
  const {
    cdcState,
    activeStudent,
    books,
    studySessions,
    examAttempts,
    assignments,
    readingProgress,
    customQaItems,
    showToast,
  } = useSchool();

  const [reportType, setReportType] = useState<ReportTypeId>('my_progress');
  const [subjectFilter, setSubjectFilter] = useState<'all' | CdcSubjectId>('all');
  const [orientation, setOrientation] = useState<ReportOrientation>('portrait');
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const reportModel = useMemo(
    () =>
      buildOfficialReportModel({
        reportType,
        orientation,
        subjectFilter,
        cdcState,
        activeStudent,
        books,
        studySessions,
        examAttempts,
        assignments,
        readingProgress,
        customQa: customQaItems,
      }),
    [
      reportType,
      orientation,
      subjectFilter,
      cdcState,
      activeStudent,
      books,
      studySessions,
      examAttempts,
      assignments,
      readingProgress,
      customQaItems,
    ]
  );

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      await downloadOfficialReportPdf(reportModel);
      showToast(`${reportModel.reportTitleEn} PDF downloaded (${orientation.toUpperCase()} A4)!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate PDF report.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handlePrintA4 = () => {
    const styleId = 'mss-dynamic-print-orientation';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: A4 ${orientation}; margin: 12mm; } }`;
    window.print();
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900">
      {/* Controls Header (hidden during print) */}
      <div className="no-print flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-700 dark:text-blue-400" />
            <span>Student Study PDF Reports &amp; A4 Print Studio (१० अध्ययन प्रतिवेदन)</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Nepali Unicode (देवनागरी अक्षर र मात्रा), MY SMART SCHOOL Logo, BS &amp; AD Dates, exact A4 Portrait/Landscape PDF download &amp; Print Preview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as 'all' | CdcSubjectId)}
            aria-label="Filter report by subject"
            className="h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All 4 Subjects (सबै विषय)</option>
            {NEPAL_CDC_SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameNe} ({s.nameEn})
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setOrientation('portrait')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                orientation === 'portrait'
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <RectangleVertical className="h-3.5 w-3.5" />
              <span>A4 Portrait</span>
            </button>
            <button
              type="button"
              onClick={() => setOrientation('landscape')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                orientation === 'landscape'
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <RectangleHorizontal className="h-3.5 w-3.5" />
              <span>A4 Landscape</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrintA4}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-4 w-4" />
            <span>Print A4</span>
          </button>

          <button
            type="button"
            disabled={generatingPdf}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {generatingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{generatingPdf ? 'Building PDF...' : 'Download Study PDF'}</span>
          </button>
        </div>
      </div>

      {/* 10 Student Study Report Selector Grid */}
      <div className="no-print grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {STUDENT_REPORT_CATALOG.map((item) => {
          const selected = reportType === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setReportType(item.id)}
              className={`rounded-xl border p-3 text-left transition-all ${
                selected
                  ? 'border-blue-600 bg-blue-50/70 shadow-xs dark:border-blue-500 dark:bg-blue-950/40'
                  : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                  {item.titleEn}
                </span>
                {selected && <CheckCircle2 className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0" />}
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                {item.titleNe}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live A4 Print & PDF Preview Sheet */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-100/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
        <div
          className={`print-only-sheet mx-auto rounded-lg border border-slate-300 bg-white p-6 text-slate-900 shadow-sm ${
            orientation === 'landscape' ? 'max-w-[980px]' : 'max-w-[760px]'
          }`}
        >
          {/* Header with MY SMART SCHOOL Logo */}
          <div className="flex flex-col gap-3 rounded-lg border-b-4 border-blue-700 bg-blue-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white shadow-xs">
                <GraduationCap className="h-8 w-8" />
              </div>
              <div>
                <p className="font-display text-lg font-extrabold tracking-tight text-blue-900">
                  MY SMART SCHOOL
                </p>
                <p className="text-xs font-semibold text-slate-700">
                  Nepal CDC Student Study Report · {reportModel.district}
                </p>
                <p className="mt-0.5 text-sm font-bold text-blue-700">
                  {reportModel.reportTitleNe} ({reportModel.reportTitleEn})
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs space-y-0.5">
              <p className="font-bold text-slate-900">नेपाली मिति: {reportModel.nepaliDateBs}</p>
              <p className="text-slate-600">English Date: {reportModel.englishDateAd}</p>
              <p className="text-slate-600">शैक्षिक वर्ष: {reportModel.academicYear}</p>
            </div>
          </div>

          {/* Student, Class & Subject Metadata Bar */}
          <div className="mt-4 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900">
                विद्यार्थी (Student): <span className="text-blue-800">{reportModel.studentName}</span>
              </span>
              <span className="font-bold text-blue-800">
                कक्षा (Class): {reportModel.classLevel}
              </span>
            </div>
            <p className="font-medium text-slate-600">
              विषय (Subject): <span className="font-semibold text-slate-800">{reportModel.subjectLabel}</span>
            </p>
          </div>

          {/* Summary KPI Grid */}
          {reportModel.metrics.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {reportModel.metrics.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-blue-200 bg-white px-3 py-2.5"
                >
                  <p className="text-[11px] font-semibold text-slate-500">{m.label}</p>
                  <p className="mt-1 font-display text-lg font-extrabold text-blue-900">
                    {m.value}
                  </p>
                  {m.sublabel && <p className="text-[10px] text-slate-500">{m.sublabel}</p>}
                </div>
              ))}
            </div>
          )}

          {/* Formatted Tables */}
          <div className="mt-5 space-y-5">
            {reportModel.sections.map((sec, sIdx) => (
              <div key={sIdx}>
                <h3 className="mb-2 text-sm font-bold text-slate-900">{sec.title}</h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-blue-800 text-white">
                        {sec.headers.map((h, hi) => (
                          <th key={hi} className="px-3 py-2 font-semibold border-r border-blue-700 last:border-r-0">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {sec.rows.map((row, ri) => (
                        <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                          {row.map((cell, ci) => (
                            <td
                              key={ci}
                              className="px-3 py-2 text-slate-800 border-r border-slate-200 last:border-r-0"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          {/* Study Guidance Box */}
          {reportModel.remarks.length > 0 && (
            <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
              <p className="font-bold text-emerald-900">
                अध्ययन सुझाव र टिप्पणी (Study Guidance &amp; Remarks):
              </p>
              <ul className="mt-1.5 space-y-1 text-slate-800">
                {reportModel.remarks.map((r, idx) => (
                  <li key={idx}>• {r}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Student & Parent Sign-off */}
          <div className="mt-8 grid grid-cols-2 gap-12 pt-4 text-center text-[11px] font-semibold text-slate-600">
            <div className="border-t border-slate-400 pt-1.5">विद्यार्थी (Student)</div>
            <div className="border-t border-slate-400 pt-1.5">अभिभावक (Parent)</div>
          </div>

          {/* Footer */}
          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-2.5 text-[11px] text-slate-500">
            <span>MY SMART SCHOOL · Nepal CDC Student Study Report</span>
            <span className="font-mono-num font-bold text-blue-900">
              Page 1 of 1 (पृष्ठ {toNepaliDigits(1)} / {toNepaliDigits(1)})
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
