import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NEPAL_CDC_CLASS_1_TO_10_CATALOG } from '../src/lib/nepalCdcCatalog';
import { buildClientBuiltInCatalog } from '../src/lib/builtInEducationCatalog';

const assetsDir = path.resolve(process.argv[2] || '/tmp/mss-android-apk-build/assets');
const publicDir = path.join(assetsDir, 'public');
const cdcPdfOutDir = path.join(assetsDir, 'cdc-pdfs');
const cdcCacheSrcDir = path.resolve('cdc-pdf-cache');

fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(cdcPdfOutDir, { recursive: true });

function sha256File(filePath: string): string {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.allocUnsafe(1024 * 1024);
    let n = 0;
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, n));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

const catalogById = new Map(NEPAL_CDC_CLASS_1_TO_10_CATALOG.map((c) => [c.id, c]));
const cachedIds: string[] = [];
const cachedFilesMeta: Record<string, { sizeBytes: number; sha256: string; fileName: string }> = {};
const indexLines: string[] = [];

if (fs.existsSync(cdcCacheSrcDir)) {
  const entries = fs.readdirSync(cdcCacheSrcDir).filter((f) => f.endsWith('.pdf')).sort();
  for (const file of entries) {
    const srcPath = path.join(cdcCacheSrcDir, file);
    const stat = fs.statSync(srcPath);
    if (!stat.isFile() || stat.size < 10_000) continue;

    // Validate %PDF magic header
    const fd = fs.openSync(srcPath, 'r');
    const hdr = Buffer.alloc(4);
    fs.readSync(fd, hdr, 0, 4, 0);
    fs.closeSync(fd);
    if (hdr.toString('ascii') !== '%PDF') continue;

    const id = file.replace(/\.pdf$/i, '');
    const destPath = path.join(cdcPdfOutDir, `${id}.pdf`);
    fs.copyFileSync(srcPath, destPath);

    const sha256 = sha256File(srcPath);
    const catItem = catalogById.get(id);
    const originalFileName = catItem?.fileName || file;

    cachedIds.push(id);
    cachedFilesMeta[id] = {
      sizeBytes: stat.size,
      sha256,
      fileName: originalFileName,
    };
    indexLines.push(`${id}|${sha256}|${originalFileName}`);
  }
}

// 1. Write /api/cdc-books/cached manifest
fs.writeFileSync(
  path.join(publicDir, 'cdc-cached-manifest.json'),
  JSON.stringify(
    {
      ok: true,
      bundledInApk: true,
      count: cachedIds.length,
      ids: cachedIds,
      files: cachedFilesMeta,
    },
    null,
    2
  )
);

// 2. Write lightweight line-delimited SHA-256 & filename lookup index for LocalAssetServer.java
fs.writeFileSync(path.join(publicDir, 'apk-book-index.json'), indexLines.join('\n') + '\n');

// 3. Write complete /api/education-hub/catalog offline JSON (all School CDC + Islamic books)
const baseCatalog = buildClientBuiltInCatalog();
const enrichedBooks = baseCatalog.map((b) => {
  const pdfMeta = cachedFilesMeta[b.id];
  if (pdfMeta) {
    return {
      ...b,
      fileSizeBytes: pdfMeta.sizeBytes,
      sha256: pdfMeta.sha256,
      hasDownloadableFile: true,
      published: true,
    };
  }
  return b;
});

fs.writeFileSync(
  path.join(publicDir, 'offline-catalog.json'),
  JSON.stringify({
    ok: true,
    bundledInApk: true,
    generatedAt: Date.now(),
    books: enrichedBooks,
  })
);

const totalPdfBytes = Object.values(cachedFilesMeta).reduce((sum, m) => sum + m.sizeBytes, 0);
console.log(
  `Bundled ${cachedIds.length} official Nepal CDC PDF textbooks (${(totalPdfBytes / (1024 * 1024)).toFixed(1)} MB) + ${enrichedBooks.filter((b) => b.module === 'islamic').length} Islamic books into APK assets.`
);
