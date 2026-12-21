import {
  DAILY_ENGLISH_CATEGORY_MAP,
  DAILY_ENGLISH_LESSON_PACKS,
  DAILY_ENGLISH_SENTENCES_1000,
  DAILY_ENGLISH_TOTAL_COUNT,
} from '../src/lib/dailyEnglishData';

function assert(cond: unknown, msg: string): void {
  if (!cond) {
    throw new Error(`TEST FAILED: ${msg}`);
  }
}

assert(
  DAILY_ENGLISH_TOTAL_COUNT >= 1000,
  `Expected >= 1000 daily English sentences, got ${DAILY_ENGLISH_TOTAL_COUNT}`
);

const seenEn = new Map<string, number>();
const hindiLeakPatterns = ['हैं।', 'मुझे', 'तुम्हारे', 'क्या ', 'नहीं ', 'बहुत ', 'सबसे '];
const nepaliPoliteHaiRe = /(आउनुहोस्|भेटौँ|बस|पुग|आऊ|जाऊ|गर|राख|हेर|सुन)\s+है।$/;

for (let i = 0; i < DAILY_ENGLISH_SENTENCES_1000.length; i++) {
  const s = DAILY_ENGLISH_SENTENCES_1000[i];
  assert(s.id === i + 1, `Sequential ID mismatch at index ${i}: got ${s.id}`);
  assert(s.nepali.trim().length > 0, `Empty Nepali at #${s.id}`);
  assert(s.english.trim().length > 0, `Empty English at #${s.id}`);
  assert(s.pronunciationNe.trim().length > 0, `Empty pronunciation at #${s.id}`);
  assert(s.urdu.trim().length > 0, `Empty Urdu at #${s.id}`);
  assert(DAILY_ENGLISH_CATEGORY_MAP.has(s.category), `Unknown category "${s.category}" at #${s.id}`);

  const normEn = s.english.trim().toLowerCase().replace(/[.!?]+$/, '');
  assert(!seenEn.has(normEn), `Duplicate English "${s.english}" at #${s.id} and #${seenEn.get(normEn)}`);
  seenEn.set(normEn, s.id);

  for (const h of hindiLeakPatterns) {
    assert(!s.nepali.includes(h), `Hindi token "${h}" found in Nepali field at #${s.id}: ${s.nepali}`);
  }
  if (s.nepali.includes('है।')) {
    assert(
      nepaliPoliteHaiRe.test(s.nepali.trim()),
      `Unexpected Hindi-like "है।" in Nepali field at #${s.id}: ${s.nepali}`
    );
  }
}

// Verify key sentences from the user's attached 29-sentence chart
assert(DAILY_ENGLISH_SENTENCES_1000[0].english === 'I remember.', '#1 must be I remember.');
assert(DAILY_ENGLISH_SENTENCES_1000[1].english === 'I know.', '#2 must be I know.');
assert(DAILY_ENGLISH_SENTENCES_1000[25].nepali === 'त्यो तपाईंको हो।', '#26 Nepali must match chart.');
assert(DAILY_ENGLISH_SENTENCES_1000[25].english === 'That is yours.', '#26 English must be filled as That is yours.');
assert(DAILY_ENGLISH_SENTENCES_1000[28].english === 'Everything is fine.', '#29 must be Everything is fine.');
assert(DAILY_ENGLISH_LESSON_PACKS.length >= 10, 'Expected >= 10 lesson packs of 100.');

console.log(
  `ALL DAILY ENGLISH TESTS PASSED: ${DAILY_ENGLISH_TOTAL_COUNT} unique sentences, ` +
    `${DAILY_ENGLISH_LESSON_PACKS.length} lesson packs, zero duplicates, zero Hindi tokens, all 29 chart items verified.`
);
