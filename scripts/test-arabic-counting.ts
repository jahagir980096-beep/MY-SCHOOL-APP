import assert from 'node:assert/strict';
import {
  ARABIC_COUNTING_1_TO_1000,
  ARABIC_COUNTING_LESSONS,
  getArabicCountingByNumber,
} from '../src/lib/arabicCountingData';

assert.equal(ARABIC_COUNTING_1_TO_1000.length, 1000, 'Must have exactly 1000 entries');
assert.equal(ARABIC_COUNTING_LESSONS.length, 10, 'Must have 10 lessons of 100 numbers each');

const seenValues = new Set<number>();
const seenArabic = new Set<string>();
const seenNepali = new Set<string>();
const seenEnglish = new Set<string>();
const seenUrdu = new Set<string>();

for (let i = 1; i <= 1000; i++) {
  const entry = getArabicCountingByNumber(i);
  assert.ok(entry, `Missing number ${i}`);
  assert.equal(entry.value, i);
  assert.ok(entry.arabicNumeral.length > 0, `Empty Arabic numeral at ${i}`);
  assert.ok(entry.arabicWord.trim().length > 0, `Empty Arabic word at ${i}`);
  assert.ok(entry.nepaliPronunciation.trim().length > 0, `Empty Nepali pronunciation at ${i}`);
  assert.ok(entry.nepali.trim().length > 0, `Empty Nepali translation at ${i}`);
  assert.ok(entry.english.trim().length > 0, `Empty English translation at ${i}`);
  assert.ok(entry.urdu.trim().length > 0, `Empty Urdu translation at ${i}`);

  const expectedLine = `${entry.arabicWord} (${entry.nepaliPronunciation}) | ${entry.nepali} | ${entry.english} | ${entry.urdu}`;
  assert.equal(entry.formattedLine, expectedLine, `Format mismatch at ${i}`);

  assert.ok(!seenValues.has(entry.value), `Duplicate value ${i}`);
  assert.ok(!seenArabic.has(entry.arabicWord), `Duplicate Arabic word at ${i}: ${entry.arabicWord}`);
  assert.ok(!seenNepali.has(entry.nepali), `Duplicate Nepali word at ${i}: ${entry.nepali}`);
  assert.ok(!seenEnglish.has(entry.english), `Duplicate English word at ${i}: ${entry.english}`);
  assert.ok(!seenUrdu.has(entry.urdu), `Duplicate Urdu word at ${i}: ${entry.urdu}`);

  seenValues.add(entry.value);
  seenArabic.add(entry.arabicWord);
  seenNepali.add(entry.nepali);
  seenEnglish.add(entry.english);
  seenUrdu.add(entry.urdu);
}

// Verify exact examples requested by the user
assert.equal(getArabicCountingByNumber(1)!.formattedLine, 'واحد (वाहिद) | एक | One | ایک');
assert.equal(getArabicCountingByNumber(2)!.formattedLine, 'اثنان (इस्नान) | दुई | Two | دو');
assert.equal(getArabicCountingByNumber(3)!.formattedLine, 'ثلاثة (सलासा) | तीन | Three | تین');

// Verify key grammar milestones
assert.equal(getArabicCountingByNumber(10)!.arabicWord, 'عشرة');
assert.equal(getArabicCountingByNumber(11)!.arabicWord, 'أحد عشر');
assert.equal(getArabicCountingByNumber(12)!.arabicWord, 'اثنا عشر');
assert.equal(getArabicCountingByNumber(20)!.arabicWord, 'عشرون');
assert.equal(getArabicCountingByNumber(21)!.arabicWord, 'واحد وعشرون');
assert.equal(getArabicCountingByNumber(99)!.arabicWord, 'تسعة وتسعون');
assert.equal(getArabicCountingByNumber(100)!.arabicWord, 'مئة');
assert.equal(getArabicCountingByNumber(100)!.nepali, 'एक सय');
assert.equal(getArabicCountingByNumber(100)!.urdu, 'ایک سو');
assert.equal(getArabicCountingByNumber(101)!.arabicWord, 'مئة وواحد');
assert.equal(getArabicCountingByNumber(200)!.arabicWord, 'مئتان');
assert.equal(getArabicCountingByNumber(500)!.arabicWord, 'خمسمئة');
assert.equal(getArabicCountingByNumber(999)!.arabicWord, 'تسعمئة وتسعة وتسعون');
assert.equal(getArabicCountingByNumber(1000)!.arabicWord, 'ألف');
assert.equal(getArabicCountingByNumber(1000)!.nepali, 'एक हजार');
assert.equal(getArabicCountingByNumber(1000)!.english, 'One thousand');
assert.equal(getArabicCountingByNumber(1000)!.urdu, 'ایک ہزار');

// Verify zero Hindi-specific spellings leaked into Nepali column
for (const entry of ARABIC_COUNTING_1_TO_1000) {
  assert.ok(!/ग्यारह|बारह|तेरह|पंद्रह|सोलह|सत्रह|अठारह|उन्नीस|बीस|सौ|हज़ार|दो\b/.test(entry.nepali), `Hindi spelling found in Nepali at ${entry.value}: ${entry.nepali}`);
}

// Verify lesson ranges cover 1..1000 cleanly
assert.equal(ARABIC_COUNTING_LESSONS[0].start, 1);
assert.equal(ARABIC_COUNTING_LESSONS[0].end, 100);
assert.equal(ARABIC_COUNTING_LESSONS[9].start, 901);
assert.equal(ARABIC_COUNTING_LESSONS[9].end, 1000);

console.log('Arabic Counting 1–1000 Verification: ALL CHECKS PASSED (1000/1000 unique, zero skips, exact grammar & format)');
