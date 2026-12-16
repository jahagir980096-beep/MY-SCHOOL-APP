/**
 * 100% Offline Pure-TypeScript PDF 1.4 Generator
 * Supports:
 *  1) Vector Type1 multi-page PDF generation (A4 Portrait & Landscape)
 *  2) High-DPI JPEG XObject A4 multi-page PDF generation (for 100% crisp Nepali Devanagari,
 *     Hindi, Urdu, and English Unicode rendering with zero broken glyphs or matras)
 *  3) Zero external dependencies or internet access.
 */

export interface PdfPageInput {
  header?: string;
  heading: string;
  body: string;
}

export interface PdfImagePageInput {
  jpegBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
  orientation?: 'portrait' | 'landscape';
}

function sanitizePdfAscii(text: string): string {
  const folded = text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00F7/g, '/')
    .replace(/\u00B2/g, '^2')
    .replace(/\u00B3/g, '^3');

  let out = '';
  for (let i = 0; i < folded.length; i++) {
    const code = folded.charCodeAt(i);
    if (code >= 32 && code <= 126) {
      out += folded[i];
    } else if (code === 10 || code === 13 || code === 9) {
      out += ' ';
    }
  }
  return out;
}

function escapePdfString(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function encodePdfUtf16BeHex(str: string): string {
  // PDF 1.4 Unicode string (UTF-16BE with BOM FEFF) for Info dictionary metadata (Title, Subject, Creator)
  let hex = 'FEFF';
  for (let i = 0; i < str.length; i++) {
    hex += str.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0');
  }
  return `<${hex}>`;
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const result: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      result.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let line = '';
    for (const word of words) {
      if (!line) {
        line = word;
      } else if (line.length + 1 + word.length <= maxChars) {
        line += ` ${word}`;
      } else {
        result.push(line);
        line = word;
      }
    }
    if (line) result.push(line);
  }
  return result;
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

function asciiBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

/**
 * Builds a standards-compliant PDF 1.4 binary where each page is a crisp A4 JPEG image XObject.
 * Preserves 100% of Nepali Devanagari, Hindi, and English typography, matras, conjuncts, tables, and logos.
 */
export function buildImagePagesPdfBuffer(params: {
  title: string;
  author?: string;
  subject?: string;
  pages: PdfImagePageInput[];
}): ArrayBuffer {
  const { title, author = 'MY SMART SCHOOL', subject = 'Official School Report', pages } = params;
  if (pages.length === 0) {
    throw new Error('Cannot build PDF with zero pages.');
  }

  // Object layout:
  // 1: Catalog
  // 2: Pages
  // 3: Info (UTF-16BE metadata supporting Nepali/Hindi/English titles)
  // For each page i (0..N-1):
  //   imgObjNum     = 4 + i * 3
  //   contentObjNum = 5 + i * 3
  //   pageObjNum    = 6 + i * 3
  const pageObjNums: number[] = pages.map((_, i) => 6 + i * 3);
  const totalObjects = 3 + pages.length * 3;

  const chunks: Uint8Array[] = [];
  const offsets: number[] = new Array(totalObjects + 1).fill(0);
  let cursor = 0;

  const pushChunk = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.byteLength;
  };

  // PDF 1.4 header + binary comment bytes
  pushChunk(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Obj 1: Catalog
  offsets[1] = cursor;
  pushChunk(asciiBytes('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));

  // Obj 2: Pages
  offsets[2] = cursor;
  pushChunk(
    asciiBytes(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
    )
  );

  // Obj 3: Info
  offsets[3] = cursor;
  pushChunk(
    asciiBytes(
      `3 0 obj\n<< /Title ${encodePdfUtf16BeHex(title)} /Author ${encodePdfUtf16BeHex(author)} /Subject ${encodePdfUtf16BeHex(subject)} /Creator ${encodePdfUtf16BeHex('MY SMART SCHOOL')} >>\nendobj\n`
    )
  );

  pages.forEach((pg, i) => {
    const imgObjNum = 4 + i * 3;
    const contentObjNum = 5 + i * 3;
    const pageObjNum = 6 + i * 3;

    const isLandscape = pg.orientation === 'landscape';
    const mediaW = isLandscape ? 842 : 595;
    const mediaH = isLandscape ? 595 : 842;

    // Image XObject
    offsets[imgObjNum] = cursor;
    pushChunk(
      asciiBytes(
        `${imgObjNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${Math.round(pg.widthPx)} /Height ${Math.round(pg.heightPx)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpegBytes.byteLength} >>\nstream\n`
      )
    );
    pushChunk(pg.jpegBytes);
    pushChunk(asciiBytes('\nendstream\nendobj\n'));

    // Content Stream (draw image to exact A4 MediaBox)
    const contentStr = `q\n${mediaW} 0 0 ${mediaH} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets[contentObjNum] = cursor;
    pushChunk(
      asciiBytes(
        `${contentObjNum} 0 obj\n<< /Length ${contentStr.length} >>\nstream\n${contentStr}endstream\nendobj\n`
      )
    );

    // Page Object
    offsets[pageObjNum] = cursor;
    pushChunk(
      asciiBytes(
        `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${mediaW} ${mediaH}] /Resources << /XObject << /Im0 ${imgObjNum} 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
      )
    );
  });

  // Cross-reference table
  const xrefOffset = cursor;
  let xref = `xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= totalObjects; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  pushChunk(asciiBytes(xref + trailer));

  const finalBytes = concatUint8Arrays(chunks);
  const outBuf = new ArrayBuffer(finalBytes.byteLength);
  new Uint8Array(outBuf).set(finalBytes);
  return outBuf;
}

/**
 * Pure-TS vector PDF 1.4 textbook/document generator (works in both Browser & headless Node.js).
 */
export function buildOfflinePdfBuffer(params: {
  bookTitle: string;
  subjectName: string;
  classLevel: string;
  orientation?: 'portrait' | 'landscape';
  pages: PdfPageInput[];
}): ArrayBuffer {
  const { bookTitle, subjectName, classLevel, orientation = 'portrait', pages } = params;
  const safePages =
    pages.length > 0 ? pages : [{ heading: bookTitle, body: 'Digital School Textbook' }];

  const isLandscape = orientation === 'landscape';
  const pageW = isLandscape ? 842 : 595;
  const pageH = isLandscape ? 595 : 842;
  const marginX = 44;
  const contentW = pageW - marginX * 2;
  const maxBodyChars = isLandscape ? 112 : 78;

  // Objects:
  // 1: Catalog
  // 2: Pages
  // 3: Font Regular (Helvetica)
  // 4: Font Bold (Helvetica-Bold)
  // 5: Info (UTF-16BE metadata preserving Nepali/Hindi Unicode titles)
  // For each page i (0..N-1):
  //   pageObjNum = 6 + i * 2
  //   contentObjNum = 7 + i * 2
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  for (let i = 0; i < safePages.length; i++) {
    pageObjNums.push(6 + i * 2);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${safePages.length} >>\nendobj\n`
  );
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');
  objects.push(
    `5 0 obj\n<< /Title ${encodePdfUtf16BeHex(bookTitle)} /Subject ${encodePdfUtf16BeHex(subjectName)} /Creator ${encodePdfUtf16BeHex('MY SMART SCHOOL')} >>\nendobj\n`
  );

  const topTitle = sanitizePdfAscii(`${bookTitle}  |  ${subjectName} (${classLevel})`);

  safePages.forEach((p, idx) => {
    const pageObjNum = 6 + idx * 2;
    const contentObjNum = 7 + idx * 2;

    const cmds: string[] = [];
    const bannerY = pageH - 64;
    cmds.push('0.94 0.96 1.0 rg');
    cmds.push(`${marginX} ${bannerY} ${contentW} 36 re f`);
    cmds.push('0.11 0.31 0.85 rg');
    cmds.push(`${marginX} ${bannerY - 2} ${contentW} 2 re f`);

    cmds.push('0.11 0.31 0.85 rg');
    cmds.push(`BT /F2 9 Tf ${marginX + 10} ${bannerY + 18} Td`);
    cmds.push(`(${escapePdfString(topTitle.slice(0, 96))}) Tj ET`);

    if (p.header) {
      const hdr = sanitizePdfAscii(p.header);
      if (hdr.trim()) {
        cmds.push('0.35 0.42 0.52 rg');
        cmds.push(`BT /F1 8.5 Tf ${marginX + 10} ${bannerY + 6} Td`);
        cmds.push(`(${escapePdfString(hdr.slice(0, 100))}) Tj ET`);
      }
    }

    const headingClean = sanitizePdfAscii(p.heading) || `Page ${idx + 1}`;
    const headingLines = wrapTextLines(headingClean, isLandscape ? 78 : 54).slice(0, 2);
    let y = bannerY - 30;
    cmds.push('0.06 0.10 0.18 rg');
    for (const hl of headingLines) {
      cmds.push(`BT /F2 15 Tf ${marginX + 4} ${y} Td (${escapePdfString(hl)}) Tj ET`);
      y -= 20;
    }

    cmds.push(`0.85 0.88 0.92 RG 0.8 w ${marginX + 4} ${y + 6} m ${pageW - marginX - 4} ${y + 6} l S`);
    y -= 14;

    const asciiBody = sanitizePdfAscii(p.body);
    const hasMostlyNonAscii =
      p.body.trim().length > 20 &&
      asciiBody.replace(/\s+/g, '').length < p.body.trim().length * 0.25;
    const bodyForPdf = hasMostlyNonAscii
      ? `${asciiBody.trim() ? `${asciiBody.trim()}\n\n` : ''}[Nepali / Devanagari Unicode Textbook Page]\nOpen Text Reader mode to read the full Nepali Unicode text with Read Aloud voice support.`
      : asciiBody;

    const lines = wrapTextLines(bodyForPdf, maxBodyChars);
    cmds.push('0.14 0.18 0.25 rg');
    for (const line of lines) {
      if (y < 64) break;
      if (line === '') {
        y -= 9;
        continue;
      }
      const isBullet = line.startsWith('* ') || line.startsWith('- ') || /^\d+\.\s/.test(line);
      const font = isBullet ? '/F2' : '/F1';
      cmds.push(`BT ${font} 11 Tf ${marginX + 4} ${y} Td (${escapePdfString(line)}) Tj ET`);
      y -= 16;
    }

    cmds.push(`0.88 0.90 0.94 RG 0.6 w ${marginX + 4} 48 m ${pageW - marginX - 4} 48 l S`);
    cmds.push('0.42 0.47 0.55 rg');
    cmds.push(`BT /F1 9 Tf ${marginX + 4} 32 Td (MY SMART SCHOOL - 100% Offline Textbook) Tj ET`);
    cmds.push(
      `BT /F2 9 Tf ${pageW - marginX - 70} 32 Td (Page ${idx + 1} of ${safePages.length}) Tj ET`
    );

    const stream = cmds.join('\n');
    objects.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  const header = '%PDF-1.4\n';
  const offsets: number[] = [0];
  let bodyStr = header;

  for (const obj of objects) {
    offsets.push(bodyStr.length);
    bodyStr += obj;
  }

  const xrefOffset = bodyStr.length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  const fullPdf = bodyStr + xref + trailer;

  const bytes = new Uint8Array(fullPdf.length);
  for (let i = 0; i < fullPdf.length; i++) {
    bytes[i] = fullPdf.charCodeAt(i) & 0xff;
  }
  return bytes.buffer;
}
