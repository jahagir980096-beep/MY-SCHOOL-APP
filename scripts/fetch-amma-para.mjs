/**
 * Reproducible offline dataset builder for Juz 30 (Amma Para / अम्मा पारा).
 * Fetches ONLY verified authentic Uthmani Arabic text (Medina Mushaf) and
 * the official published Nepali Quran translation (Resource ID 108:
 * "Ahl Al-Hadith Central Society of Nepal") from api.quran.com v4.
 *
 * Verifies exact canonical Surah range (78..114 = 37 Surahs) and exact
 * Ayah counts (total 564 Ayahs) before writing src/data/ammaParaJuz30.json.
 */

import fs from 'node:fs';
import path from 'node:path';

const EXPECTED_SURAH_META = [
  { number: 78, ayahs: 40, nepaliName: 'सूरह अन-नबा', englishName: 'An-Naba' },
  { number: 79, ayahs: 46, nepaliName: 'सूरह अन-नाजिआत', englishName: "An-Nazi'at" },
  { number: 80, ayahs: 42, nepaliName: 'सूरह अबासा', englishName: 'Abasa' },
  { number: 81, ayahs: 29, nepaliName: 'सूरह अत-तक्वीर', englishName: 'At-Takwir' },
  { number: 82, ayahs: 19, nepaliName: 'सूरह अल-इन्फितार', englishName: 'Al-Infitar' },
  { number: 83, ayahs: 36, nepaliName: 'सूरह अल-मुतफ्फिफीन', englishName: 'Al-Mutaffifin' },
  { number: 84, ayahs: 25, nepaliName: 'सूरह अल-इन्शिकाक', englishName: 'Al-Inshiqaq' },
  { number: 85, ayahs: 22, nepaliName: 'सूरह अल-बुरूज', englishName: 'Al-Buruj' },
  { number: 86, ayahs: 17, nepaliName: 'सूरह अत-तारिक', englishName: 'At-Tariq' },
  { number: 87, ayahs: 19, nepaliName: 'सूरह अल-आला', englishName: "Al-A'la" },
  { number: 88, ayahs: 26, nepaliName: 'सूरह अल-गाशिया', englishName: 'Al-Ghashiyah' },
  { number: 89, ayahs: 30, nepaliName: 'सूरह अल-फज्र', englishName: 'Al-Fajr' },
  { number: 90, ayahs: 20, nepaliName: 'सूरह अल-बलद', englishName: 'Al-Balad' },
  { number: 91, ayahs: 15, nepaliName: 'सूरह अश-शम्स', englishName: 'Ash-Shams' },
  { number: 92, ayahs: 21, nepaliName: 'सूरह अल-लैल', englishName: 'Al-Layl' },
  { number: 93, ayahs: 11, nepaliName: 'सूरह अद-दुहा', englishName: 'Ad-Duhaa' },
  { number: 94, ayahs: 8, nepaliName: 'सूरह अश-शर्ह', englishName: 'Ash-Sharh' },
  { number: 95, ayahs: 8, nepaliName: 'सूरह अत-तीन', englishName: 'At-Tin' },
  { number: 96, ayahs: 19, nepaliName: 'सूरह अल-अलक', englishName: 'Al-Alaq' },
  { number: 97, ayahs: 5, nepaliName: 'सूरह अल-कद्र', englishName: 'Al-Qadr' },
  { number: 98, ayahs: 8, nepaliName: 'सूरह अल-बय्यिना', englishName: 'Al-Bayyinah' },
  { number: 99, ayahs: 8, nepaliName: 'सूरह अज-जलजला', englishName: 'Az-Zalzalah' },
  { number: 100, ayahs: 11, nepaliName: 'सूरह अल-आदियात', englishName: 'Al-Adiyat' },
  { number: 101, ayahs: 11, nepaliName: 'सूरह अल-कारिआ', englishName: "Al-Qari'ah" },
  { number: 102, ayahs: 8, nepaliName: 'सूरह अत-तकासुर', englishName: 'At-Takathur' },
  { number: 103, ayahs: 3, nepaliName: 'सूरह अल-अस्र', englishName: 'Al-Asr' },
  { number: 104, ayahs: 9, nepaliName: 'सूरह अल-हुमजा', englishName: 'Al-Humazah' },
  { number: 105, ayahs: 5, nepaliName: 'सूरह अल-फील', englishName: 'Al-Fil' },
  { number: 106, ayahs: 4, nepaliName: 'सूरह कुरैश', englishName: 'Quraysh' },
  { number: 107, ayahs: 7, nepaliName: 'सूरह अल-माऊन', englishName: "Al-Ma'un" },
  { number: 108, ayahs: 3, nepaliName: 'सूरह अल-कौसर', englishName: 'Al-Kawthar' },
  { number: 109, ayahs: 6, nepaliName: 'सूरह अल-काफिरून', englishName: 'Al-Kafirun' },
  { number: 110, ayahs: 3, nepaliName: 'सूरह अन-नस्र', englishName: 'An-Nasr' },
  { number: 111, ayahs: 5, nepaliName: 'सूरह अल-लहब', englishName: 'Al-Masad' },
  { number: 112, ayahs: 4, nepaliName: 'सूरह अल-इख्लास', englishName: 'Al-Ikhlas' },
  { number: 113, ayahs: 5, nepaliName: 'सूरह अल-फलक', englishName: 'Al-Falaq' },
  { number: 114, ayahs: 6, nepaliName: 'सूरह अन-नास', englishName: 'An-Nas' },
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
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'MY-SMART-SCHOOL-Offline-Builder/1.0',
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.json();
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
}

async function main() {
  const surahs = [];
  let totalAyahs = 0;

  for (const meta of EXPECTED_SURAH_META) {
    const [chapterData, versesData] = await Promise.all([
      fetchJson(`https://api.quran.com/api/v4/chapters/${meta.number}?language=en`),
      fetchJson(
        `https://api.quran.com/api/v4/verses/by_chapter/${meta.number}?translations=108&fields=text_uthmani&per_page=50`
      ),
    ]);

    const chapter = chapterData?.chapter;
    const verses = Array.isArray(versesData?.verses) ? versesData.verses : [];

    if (!chapter || verses.length !== meta.ayahs) {
      throw new Error(
        `Mismatch for Surah ${meta.number}: expected ${meta.ayahs} ayahs, got ${verses.length}`
      );
    }

    const ayahs = verses.map((v, idx) => {
      const expectedNum = idx + 1;
      if (v.verse_number !== expectedNum) {
        throw new Error(
          `Verse numbering mismatch in Surah ${meta.number}: expected ${expectedNum}, got ${v.verse_number}`
        );
      }
      const arabic = String(v.text_uthmani || '').trim();
      if (!arabic || !/[\u064B-\u0652]/.test(arabic)) {
        throw new Error(`Missing Arabic text or Tashkeel in ${meta.number}:${expectedNum}`);
      }
      const nepaliRaw = v.translations?.[0]?.text || '';
      const nepali = cleanNepaliTranslation(nepaliRaw);
      if (!nepali) {
        throw new Error(`Missing Nepali translation in ${meta.number}:${expectedNum}`);
      }
      return {
        number: expectedNum,
        verseKey: String(v.verse_key || `${meta.number}:${expectedNum}`),
        arabic,
        nepali,
      };
    });

    totalAyahs += ayahs.length;

    surahs.push({
      number: meta.number,
      arabicName: `سورة ${String(chapter.name_arabic || '').trim()}`,
      arabicShortName: String(chapter.name_arabic || '').trim(),
      nepaliName: meta.nepaliName,
      englishName: meta.englishName,
      englishMeaning: String(chapter.translated_name?.name || '').trim(),
      revelationPlace: chapter.revelation_place === 'madinah' ? 'मदनी' : 'मक्की',
      revelationPlaceEn: chapter.revelation_place === 'madinah' ? 'Madani' : 'Makki',
      ayahCount: ayahs.length,
      bismillahPre: Boolean(chapter.bismillah_pre),
      ayahs,
    });

    process.stdout.write(
      `Fetched Surah ${meta.number} (${meta.nepaliName}) — ${ayahs.length} Ayahs\n`
    );
  }

  if (surahs.length !== 37) {
    throw new Error(`Expected 37 Surahs, got ${surahs.length}`);
  }
  if (totalAyahs !== 564) {
    throw new Error(`Expected 564 Ayahs total, got ${totalAyahs}`);
  }

  const dataset = {
    titleNepali: 'अम्मा पारा (३०औँ पारा)',
    titleEnglish: 'Juz Amma (30th Para)',
    titleArabic: 'جزء عمّ',
    bismillahArabic: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    bismillahNepali: 'अल्लाहको नामबाट (सुरु गर्दछु) जो अत्यन्तै दयालु र कृपालु हुनुहुन्छ।',
    juzNumber: 30,
    surahCount: surahs.length,
    totalAyahCount: totalAyahs,
    sources: {
      arabic: 'Medina Mushaf Uthmani Script (Quran.com API v4 / Tanzil verified)',
      nepaliTranslation: 'Ahl Al-Hadith Central Society of Nepal (Quran.com Translation ID 108)',
      bundledOffline: true,
    },
    surahs,
  };

  const outPath = path.resolve(process.cwd(), 'src/data/ammaParaJuz30.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(dataset, null, 2), 'utf8');
  console.log(`\nSUCCESS: Wrote ${outPath} (${surahs.length} Surahs, ${totalAyahs} Ayahs)`);
}

main().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
