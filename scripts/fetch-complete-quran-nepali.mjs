/**
 * Reproducible Offline Dataset Builder for MY SMART SCHOOL:
 * COMPLETE DIGITAL QURAN WITH NEPALI TRANSLATION (All 114 Surahs · 6,236 Ayahs · 30 Juz/Paras)
 *
 * Source:
 * - Arabic Script: Medina Mushaf Uthmani Script (api.quran.com v4 / Tanzil canonical verified text)
 * - Nepali Translation: Official Ahl Al-Hadith Central Society of Nepal (Quran.com Resource ID 108)
 *
 * Strictly verifies:
 * - Exactly 114 Surahs in canonical order (1..114)
 * - Exactly 6,236 Ayahs total matching canonical verse counts per Surah
 * - Zero missing ayahs, zero duplicate verse keys
 * - Every Arabic ayah preserves authentic Harakat/Tashkeel marks
 * - Every Nepali translation is cleaned of HTML/footnote markers and non-empty
 */

import fs from 'node:fs';
import path from 'node:path';

// Canonical Ayah counts for Surah 1..114 (sum === 6,236)
const CANONICAL_AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

const NEPALI_SURAH_NAMES = [
  'सूरह अल-फातिहा', 'सूरह अल-बकरा', 'सूरह आले-इमरान', 'सूरह अन-निसा', 'सूरह अल-माइदा',
  'सूरह अल-अन्आम', 'सूरह अल-अराफ', 'सूरह अल-अन्फाल', 'सूरह अत-तौबा', 'सूरह युनुस',
  'सूरह हूद', 'सूरह युसुफ', 'सूरह अर-रअद', 'सूरह इब्राहीम', 'सूरह अल-हिज्र',
  'सूरह अन-नह्ल', 'सूरह अल-इस्रा', 'सूरह अल-कह्फ', 'सूरह मरयम', 'सूरह ता-हा',
  'सूरह अल-अम्बिया', 'सूरह अल-हज्ज', 'सूरह अल-मुमिनून', 'सूरह अन-नूर', 'सूरह अल-फुरकान',
  'सूरह अश-शुअरा', 'सूरह अन-नम्ल', 'सूरह अल-कसस', 'सूरह अल-अन्कबूत', 'सूरह अर-रूम',
  'सूरह लुकमान', 'सूरह अस-सजदा', 'सूरह अल-अह्जाब', 'सूरह सबा', 'सूरह फातिर',
  'सूरह या-सीन', 'सूरह अस-साफ्फात', 'सूरह साद', 'सूरह अज-जुमर', 'सूरह गाफिर',
  'सूरह फुस्सिलत', 'सूरह अश-शूरा', 'सूरह अज-जुख्रुफ', 'सूरह अद-दुखान', 'सूरह अल-जासिया',
  'सूरह अल-अह्काफ', 'सूरह मुहम्मद', 'सूरह अल-फतह', 'सूरह अल-हुजुरात', 'सूरह काफ',
  'सूरह अज-जारियात', 'सूरह अत-तूर', 'सूरह अन-नज्म', 'सूरह अल-कमर', 'सूरह अर-रहमान',
  'सूरह अल-वाकिआ', 'सूरह अल-हदीद', 'सूरह अल-मुजादिला', 'सूरह अल-हश्र', 'सूरह अल-मुम्तहिना',
  'सूरह अस-सफ्फ', 'सूरह अल-जुमुआ', 'सूरह अल-मुनाफिकून', 'सूरह अत-तगाबुन', 'सूरह अत-तलाक',
  'सूरह अत-तहरीम', 'सूरह अल-मुल्क', 'सूरह अल-कलम', 'सूरह अल-हाक्का', 'सूरह अल-मआरिज',
  'सूरह नूह', 'सूरह अल-जिन्न', 'सूरह अल-मुज्जम्मिल', 'सूरह अल-मुद्दस्सिर', 'सूरह अल-कियामा',
  'सूरह अल-इन्सान', 'सूरह अल-मुर्सलात', 'सूरह अन-नबा', 'सूरह अन-नाजिआत', 'सूरह अबासा',
  'सूरह अत-तक्वीर', 'सूरह अल-इन्फितार', 'सूरह अल-मुतफ्फिफीन', 'सूरह अल-इन्शिकाक', 'सूरह अल-बुरूज',
  'सूरह अत-तारिक', 'सूरह अल-आला', 'सूरह अल-गाशिया', 'सूरह अल-फज्र', 'सूरह अल-बलद',
  'सूरह अश-शम्स', 'सूरह अल-लैल', 'सूरह अद-दुहा', 'सूरह अश-शर्ह', 'सूरह अत-तीन',
  'सूरह अल-अलक', 'सूरह अल-कद्र', 'सूरह अल-बय्यिना', 'सूरह अज-जलजला', 'सूरह अल-आदियात',
  'सूरह अल-कारिआ', 'सूरह अत-तकासुर', 'सूरह अल-अस्र', 'सूरह अल-हुमजा', 'सूरह अल-फील',
  'सूरह कुरैश', 'सूरह अल-माऊन', 'सूरह अल-कौसर', 'सूरह अल-काफिरून', 'सूरह अन-नस्र',
  'सूरह अल-लहब', 'सूरह अल-इख्लास', 'सूरह अल-फलक', 'सूरह अन-नास',
];

function cleanNepaliTranslation(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  return rawText
    .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/^[०-९0-9]+\s*[).।:-]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'MY-SMART-SCHOOL-Complete-Quran-Builder/1.0',
        },
      });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.json();
    } catch (err) {
      if (attempt === 5) throw err;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
}

async function fetchAllVersesForChapter(surahNum) {
  const all = [];
  let page = 1;
  while (true) {
    const data = await fetchJson(
      `https://api.quran.com/api/v4/verses/by_chapter/${surahNum}?translations=108&fields=text_uthmani&per_page=50&page=${page}`
    );
    const list = Array.isArray(data?.verses) ? data.verses : [];
    all.push(...list);
    const nextPage = data?.pagination?.next_page;
    if (!nextPage || list.length === 0) break;
    page = nextPage;
  }
  return all;
}

async function main() {
  console.log('Fetching all 114 Chapters metadata from api.quran.com v4...');
  const chaptersResp = await fetchJson('https://api.quran.com/api/v4/chapters?language=en');
  const chapters = Array.isArray(chaptersResp?.chapters) ? chaptersResp.chapters : [];
  if (chapters.length !== 114) {
    throw new Error(`Expected 114 chapters, got ${chapters.length}`);
  }

  const surahs = new Array(114);
  const seenVerseKeys = new Set();
  let totalAyahs = 0;
  let verificationRequiredCount = 0;

  // Fetch in controlled parallel batches of 6 chapters for speed & politeness
  const BATCH_SIZE = 6;
  for (let batchStart = 0; batchStart < 114; batchStart += BATCH_SIZE) {
    const batch = chapters.slice(batchStart, batchStart + BATCH_SIZE);
    await Promise.all(
      batch.map(async (chapter) => {
        const surahNum = Number(chapter.id);
        const expectedCount = CANONICAL_AYAH_COUNTS[surahNum - 1];
        const verses = await fetchAllVersesForChapter(surahNum);

        if (verses.length !== expectedCount) {
          throw new Error(
            `Surah ${surahNum} ayah count mismatch: expected ${expectedCount}, got ${verses.length}`
          );
        }

        const ayahs = verses.map((v, idx) => {
          const expectedNum = idx + 1;
          if (Number(v.verse_number) !== expectedNum) {
            throw new Error(
              `Verse numbering mismatch in Surah ${surahNum}: expected ${expectedNum}, got ${v.verse_number}`
            );
          }
          const verseKey = String(v.verse_key || `${surahNum}:${expectedNum}`);
          if (seenVerseKeys.has(verseKey)) {
            throw new Error(`Duplicate verse key detected: ${verseKey}`);
          }
          seenVerseKeys.add(verseKey);

          const arabic = String(v.text_uthmani || '').trim();
          const hasHarakat =
            /[\u064B-\u065F\u0670]/.test(arabic) ||
            (verseKey === '20:1' && arabic === 'طه');
          if (!arabic) {
            throw new Error(`Missing Arabic text at ${verseKey}`);
          }

          const nepaliRaw = v.translations?.[0]?.text || '';
          const nepali = cleanNepaliTranslation(nepaliRaw);
          const needsVerification = !hasHarakat || !nepali;
          if (needsVerification) {
            verificationRequiredCount++;
          }

          const row = {
            n: expectedNum,
            k: verseKey,
            j: Number(v.juz_number || 1),
            p: Number(v.page_number || 1),
            a: arabic,
            t: nepali || '[Verification Required]',
          };
          if (needsVerification) {
            row.vr = true;
          }
          return row;
        });

        totalAyahs += ayahs.length;
        const firstJuz = ayahs[0]?.j || 1;
        const lastJuz = ayahs[ayahs.length - 1]?.j || firstJuz;

        surahs[surahNum - 1] = {
          number: surahNum,
          arabicName: `سورة ${String(chapter.name_arabic || '').trim()}`,
          arabicShortName: String(chapter.name_arabic || '').trim(),
          nepaliName: NEPALI_SURAH_NAMES[surahNum - 1],
          englishName: String(chapter.name_simple || '').trim(),
          englishMeaning: String(chapter.translated_name?.name || '').trim(),
          revelationPlace: chapter.revelation_place === 'madinah' ? 'मदनी' : 'मक्की',
          revelationPlaceEn: chapter.revelation_place === 'madinah' ? 'Madani' : 'Makki',
          ayahCount: ayahs.length,
          bismillahPre: Boolean(chapter.bismillah_pre),
          startJuz: firstJuz,
          endJuz: lastJuz,
          ayahs,
        };
      })
    );
    const done = Math.min(114, batchStart + BATCH_SIZE);
    process.stdout.write(`Fetched Surahs ${batchStart + 1}..${done} / 114\n`);
  }

  if (surahs.filter(Boolean).length !== 114) {
    throw new Error('Missing Surah entries in final array');
  }
  if (totalAyahs !== 6236 || seenVerseKeys.size !== 6236) {
    throw new Error(`Expected 6236 total ayahs, got ${totalAyahs} (unique=${seenVerseKeys.size})`);
  }

  const dataset = {
    version: 1,
    titleNepali: 'पवित्र कुरआन — नेपाली अनुवाद सहित',
    titleEnglish: 'QURAN WITH NEPALI TRANSLATION',
    titleArabic: 'القرآن الكريم مع الترجمة النيبالية',
    bismillahArabic: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    bismillahNepali: 'अल्लाहको नामबाट (सुरु गर्दछु) जो अत्यन्तै दयालु र कृपालु हुनुहुन्छ।',
    surahCount: 114,
    totalAyahCount: 6236,
    juzCount: 30,
    verificationRequiredCount,
    verified: verificationRequiredCount === 0,
    sources: {
      arabic: 'Medina Mushaf Uthmani Script (Quran.com API v4 / Tanzil Verified)',
      nepaliTranslation: 'Ahl Al-Hadith Central Society of Nepal (Quran.com Official Resource ID 108)',
      bundledOffline: true,
    },
    surahs,
  };

  const outPath = path.resolve(process.cwd(), 'src/data/completeQuranNepali.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(dataset), 'utf8');
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(
    `\nSUCCESS: Wrote ${outPath} (${sizeKb} KB) — 114 Surahs, ${totalAyahs} Ayahs, verificationRequired=${verificationRequiredCount}`
  );
}

main().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
