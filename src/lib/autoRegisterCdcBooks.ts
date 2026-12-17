import { dbGetAll, dbPutMany } from './localDb';
import { NEPAL_CDC_CLASS_1_TO_10_CATALOG } from './nepalCdcCatalog';
import { matchCatalogBook } from './offlineStorage';
import { DEFAULT_GRADE1_CLASSROOM_ID, toNepaliClassLabel } from './classroomLogic';
import { safeParseJsonResponse } from './builtInEducationCatalog';
import type { Book, ClassroomRecord, Subject } from '../types';

function resolveSubjectColorAndIcon(subjectName: string): { colorKey: string; iconKey: string } {
  const lower = subjectName.toLowerCase();
  if (lower.includes('math')) return { colorKey: 'amber', iconKey: 'calculator' };
  if (lower.includes('science') || lower.includes('serofero')) return { colorKey: 'emerald', iconKey: 'globe' };
  if (lower.includes('nepali')) return { colorKey: 'rose', iconKey: 'languages' };
  if (lower.includes('social')) return { colorKey: 'violet', iconKey: 'globe' };
  return { colorKey: 'blue', iconKey: 'book-open' };
}

function isSameSubjectName(existingName: string, target: string): boolean {
  const a = existingName.trim().toLowerCase();
  const b = target.trim().toLowerCase();
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const isOptA = /opt|optional|ऐच्छिक/.test(a);
  const isOptB = /opt|optional|ऐच्छिक/.test(b);
  if (isOptA !== isOptB) return false;
  const families = [
    /\bmath(?:ematics)?\b|ganit|गणित/,
    /\bnepali\b|नेपाली/,
    /\benglish\b|अंग्रेजी/,
    /\bscience\b|विज्ञान/,
    /\bsocial\b|सामाजिक/,
    /serofero|सेरोफेरो/,
  ];
  return families.some((re) => re.test(a) && re.test(b));
}

/**
 * Non-destructively registers any Nepal CDC PDF textbooks already cached on disk
 * or bundled inside the Android APK (/api/cdc-books/cached) into IndexedDB book metadata.
 * - Never overwrites or deletes existing user books, bookmarks, notes, or chapters.
 * - Avoids duplicating 491 MB into IndexedDB: PdfReaderView streams directly via /api/local-pdfs/:id.
 */
export async function autoRegisterCachedCdcBooks(ownerId: string): Promise<number> {
  if (
    typeof window === 'undefined' ||
    (window.location.protocol !== 'http:' && window.location.protocol !== 'https:')
  ) {
    return 0;
  }

  let cachedIds: string[] = [];
  let cachedSizes: Record<string, number> = {};
  try {
    const resp = await fetch('/api/cdc-books/cached', { cache: 'no-store' });
    const parsed = await safeParseJsonResponse<{
      ok?: boolean;
      ids?: string[];
      files?: Record<string, { sizeBytes?: number }>;
    }>(resp);
    if (!parsed.ok || !Array.isArray(parsed.data?.ids) || parsed.data.ids.length === 0) {
      return 0;
    }
    cachedIds = parsed.data.ids;
    if (parsed.data.files && typeof parsed.data.files === 'object') {
      for (const [k, v] of Object.entries(parsed.data.files)) {
        if (v && typeof v.sizeBytes === 'number') cachedSizes[k] = v.sizeBytes;
      }
    }
  } catch {
    return 0;
  }

  const cachedSet = new Set(cachedIds);
  const [existingClassrooms, existingSubjects, existingBooks] = await Promise.all([
    dbGetAll<ClassroomRecord>('classrooms'),
    dbGetAll<Subject>('subjects'),
    dbGetAll<Book>('books'),
  ]);

  const now = Date.now();
  const allClassrooms = [...existingClassrooms];
  const classroomsToCreate: ClassroomRecord[] = [];
  const subjectsToCreate: Subject[] = [];
  const booksToUpsert: Book[] = [];
  const allSubjects = [...existingSubjects];

  const ensureClassroomForGrade = (gradeNumber: number): ClassroomRecord => {
    const found =
      allClassrooms.find((c) => c.gradeNumber === gradeNumber) ||
      (gradeNumber === 1
        ? allClassrooms.find((c) => c.id === DEFAULT_GRADE1_CLASSROOM_ID)
        : undefined);
    if (found) return found;

    const id = gradeNumber === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${gradeNumber}`;
    const created: ClassroomRecord = {
      id,
      ownerId,
      name: toNepaliClassLabel(gradeNumber),
      gradeNumber,
      academicYear: '2083 BS (2026-2027)',
      description: `नेपाल पाठ्यक्रम ${toNepaliClassLabel(gradeNumber)} का आधिकारिक पाठ्यपुस्तकहरू।`,
      status: 'active',
      allowStudentViewWhenArchived: false,
      startedAt: now,
      isDefaultGrade1: gradeNumber === 1 ? true : undefined,
      createdAt: now,
      updatedAt: now,
    };
    allClassrooms.push(created);
    classroomsToCreate.push(created);
    return created;
  };

  const findRegisteredBook = (catalogId: string, fileName: string, titleNe: string, titleEn: string) => {
    const fnLower = fileName.toLowerCase();
    const tNeLower = titleNe.toLowerCase();
    const tEnLower = titleEn.toLowerCase();
    return existingBooks.find((b) => {
      if (b.id === catalogId) return true;
      if (b.fileName.toLowerCase() === fnLower) return true;
      if (b.title.toLowerCase() === tNeLower || (tEnLower && b.title.toLowerCase() === tEnLower)) return true;
      const matched = matchCatalogBook(b.id, { fileName: b.fileName, title: b.title });
      return Boolean(matched && matched.id === catalogId);
    });
  };

  for (const item of NEPAL_CDC_CLASS_1_TO_10_CATALOG) {
    if (!cachedSet.has(item.id)) continue;

    const classroom = ensureClassroomForGrade(item.gradeNumber);
    const classroomId = classroom.id;

    let subject = allSubjects.find(
      (s) => isSameSubjectName(s.name, item.subjectName) && s.classroomId === classroomId
    );

    if (!subject) {
      const { colorKey, iconKey } = resolveSubjectColorAndIcon(item.subjectName);
      const safeSubKey = item.subjectName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const newSub: Subject = {
        id: `sub_cdc_g${item.gradeNumber}_${safeSubKey}`,
        ownerId,
        classroomId,
        name: item.subjectName,
        iconKey,
        colorKey,
        description: `Official Nepal CDC ${toNepaliClassLabel(item.gradeNumber)} ${item.subjectName}`,
        status: 'active',
        order: allSubjects.length + 1,
        createdAt: now,
        updatedAt: now,
      };
      allSubjects.push(newSub);
      subjectsToCreate.push(newSub);
      subject = newSub;
    }

    const existingBook = findRegisteredBook(item.id, item.fileName, item.titleNe, item.titleEn);
    if (existingBook) {
      // Non-destructively repair classroomId & subjectId if a Grade 2-10 book was previously untagged
      if (existingBook.classroomId !== classroomId || !existingBook.classroomId) {
        booksToUpsert.push({
          ...existingBook,
          classroomId,
          subjectId: subject.id,
          subjectName: subject.name,
          classLevel: toNepaliClassLabel(item.gradeNumber),
          updatedAt: now,
        });
      }
      continue;
    }

    const newBook: Book = {
      id: item.id,
      ownerId,
      classroomId,
      title: item.titleNe,
      subjectId: subject.id,
      subjectName: subject.name,
      classLevel: toNepaliClassLabel(item.gradeNumber),
      academicYear: '2083 BS (2026-2027)',
      author: item.publisher,
      publisher: item.publisher,
      language: item.language === 'en' ? 'en' : 'ne',
      description: `${item.titleEn} — Pre-installed Official Nepal CDC Offline Textbook (${item.classLabelNe})`,
      version: '1.0.0',
      coverColor: '#005F56',
      status: 'active',
      approvedByParent: true,
      preferredReadingMode: 'original_pdf',
      totalPages: 0,
      fileSizeBytes: cachedSizes[item.id] || 0,
      fileName: item.fileName,
      indexStatus: 'indexed',
      createdAt: now - item.gradeNumber * 1000,
      updatedAt: now,
    };
    booksToUpsert.push(newBook);
  }

  if (classroomsToCreate.length > 0) {
    await dbPutMany('classrooms', classroomsToCreate);
  }
  if (subjectsToCreate.length > 0) {
    await dbPutMany('subjects', subjectsToCreate);
  }
  if (booksToUpsert.length > 0) {
    await dbPutMany('books', booksToUpsert);
  }
  return booksToUpsert.length;
}
