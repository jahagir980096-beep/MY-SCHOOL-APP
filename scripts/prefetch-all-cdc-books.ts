#!/usr/bin/env npx tsx
/**
 * MY SMART SCHOOL — Official Nepal CDC Class 1-10 PDF Pre-Cache Downloader
 *
 * Downloads all 46 verified official Nepal CDC / E-Pustakalaya textbooks into
 * `cdc-pdf-cache/` using atomic `.tmp` writes and `%PDF` header verification.
 * Subsequent downloads from the app serve instantaneously via `X-CDC-Cache: HIT`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  NEPAL_CDC_CLASS_1_TO_10_CATALOG,
  type NepalCdcCatalogBook,
} from '../src/lib/nepalCdcCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const cacheDir = path.join(projectRoot, 'cdc-pdf-cache');

function getSafeKey(bookId: string): string {
  return bookId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
}

function isValidPdfFile(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  if (stat.size < 2048) return false;
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(5);
    fs.readSync(fd, header, 0, 5, 0);
    return header.toString('ascii') === '%PDF-';
  } finally {
    fs.closeSync(fd);
  }
}

async function downloadBook(
  book: NepalCdcCatalogBook,
  index: number,
  total: number
): Promise<{ id: string; grade: number; bytes: number; status: 'cached' | 'downloaded' | 'failed'; error?: string }> {
  const safeKey = getSafeKey(book.id);
  const destPath = path.join(cacheDir, `${safeKey}.pdf`);

  if (isValidPdfFile(destPath)) {
    const bytes = fs.statSync(destPath).size;
    console.log(`[${index + 1}/${total}] CACHED     Class ${book.gradeNumber} | ${book.fileName} (${(bytes / 1048576).toFixed(2)} MB)`);
    return { id: book.id, grade: book.gradeNumber, bytes, status: 'cached' };
  }

  let lastErr = 'Unknown error';
  for (let attempt = 1; attempt <= 3; attempt++) {
    const tmpPath = `${destPath}.tmp-${process.pid}-${Date.now()}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120_000);
    try {
      const resp = await fetch(book.pdfUrl, {
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MY-SMART-SCHOOL/1.0',
          Accept: 'application/pdf,*/*;q=0.8',
        },
      });

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
      }

      const arrBuf = await resp.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      if (buf.length < 2048 || buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
        throw new Error(`Invalid PDF payload (${buf.length} bytes)`);
      }

      fs.writeFileSync(tmpPath, buf);
      fs.renameSync(tmpPath, destPath);
      console.log(
        `[${index + 1}/${total}] DOWNLOADED Class ${book.gradeNumber} | ${book.fileName} (${(buf.length / 1048576).toFixed(2)} MB)`
      );
      return { id: book.id, grade: book.gradeNumber, bytes: buf.length, status: 'downloaded' };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      try {
        if (fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
      } catch {
        // ignore cleanup error
      }
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  console.error(`[${index + 1}/${total}] FAILED     Class ${book.gradeNumber} | ${book.fileName}: ${lastErr}`);
  return { id: book.id, grade: book.gradeNumber, bytes: 0, status: 'failed', error: lastErr };
}

async function main() {
  fs.mkdirSync(cacheDir, { recursive: true });
  const total = NEPAL_CDC_CLASS_1_TO_10_CATALOG.length;
  console.log(`\n==> Pre-caching all ${total} official Nepal CDC Class 1-10 PDFs into ${cacheDir}\n`);

  const concurrency = 5;
  let cursor = 0;
  const results: Array<{ id: string; grade: number; bytes: number; status: 'cached' | 'downloaded' | 'failed'; error?: string }> = [];

  async function worker() {
    while (cursor < total) {
      const idx = cursor++;
      const book = NEPAL_CDC_CLASS_1_TO_10_CATALOG[idx];
      const res = await downloadBook(book, idx, total);
      results.push(res);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const ok = results.filter((r) => r.status !== 'failed');
  const failed = results.filter((r) => r.status === 'failed');
  const totalBytes = ok.reduce((sum, r) => sum + r.bytes, 0);

  console.log('\n================ PRE-CACHE SUMMARY ================');
  for (let g = 1; g <= 10; g++) {
    const gBooks = results.filter((r) => r.grade === g);
    const gOk = gBooks.filter((r) => r.status !== 'failed');
    const gMb = gOk.reduce((s, r) => s + r.bytes, 0) / 1048576;
    console.log(`  Class ${String(g).padStart(2, ' ')}: ${gOk.length}/${gBooks.length} books | ${gMb.toFixed(1)} MB`);
  }
  console.log('---------------------------------------------------');
  console.log(`  TOTAL   : ${ok.length}/${total} books | ${(totalBytes / 1048576).toFixed(1)} MB (${totalBytes} bytes)`);
  if (failed.length > 0) {
    console.log(`  FAILED  : ${failed.length} -> ${failed.map((f) => `${f.id} (${f.error})`).join(', ')}`);
    process.exit(1);
  }
  console.log('===================================================\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
