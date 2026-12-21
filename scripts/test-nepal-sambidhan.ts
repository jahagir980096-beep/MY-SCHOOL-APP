import {
  NEPAL_ARTICLE_MAP,
  NEPAL_CONSTITUTION_ARTICLES,
  NEPAL_CONSTITUTION_PARTS,
  NEPAL_CONSTITUTION_SCHEDULES,
  NEPAL_LEGAL_PROBLEM_GUIDES,
  searchConstitutionArticles,
  searchLegalProblems,
} from '../src/lib/nepalSambidhanData';

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(`TEST FAILED: ${msg}`);
}

// 1. Verify all 35 Parts sequentially
assert(NEPAL_CONSTITUTION_PARTS.length === 35, `Expected 35 parts, got ${NEPAL_CONSTITUTION_PARTS.length}`);
for (let i = 0; i < 35; i++) {
  assert(NEPAL_CONSTITUTION_PARTS[i].part === i + 1, `Part numbering mismatch at index ${i}`);
}

// 2. Verify all 9 Schedules sequentially
assert(NEPAL_CONSTITUTION_SCHEDULES.length === 9, `Expected 9 schedules, got ${NEPAL_CONSTITUTION_SCHEDULES.length}`);
for (let i = 0; i < 9; i++) {
  assert(NEPAL_CONSTITUTION_SCHEDULES[i].schedule === i + 1, `Schedule numbering mismatch at index ${i}`);
}

// 3. Verify all 308 Articles sequentially, complete, zero Hindi tokens
assert(
  NEPAL_CONSTITUTION_ARTICLES.length === 308,
  `Expected 308 articles, got ${NEPAL_CONSTITUTION_ARTICLES.length}`
);

const hindiTokens = ['और', 'है।', 'हैं।', 'मुझे', 'तुम्हारे', 'क्या ', 'नहीं ', 'बहुत '];
for (let i = 0; i < 308; i++) {
  const art = NEPAL_CONSTITUTION_ARTICLES[i];
  assert(art.article === i + 1, `Article mismatch at index ${i}: got ${art.article}`);
  assert(art.part >= 1 && art.part <= 35, `Invalid part ${art.part} for Article ${art.article}`);
  assert(art.titleNe.trim().length > 0, `Empty titleNe at Art ${art.article}`);
  assert(art.titleEn.trim().length > 0, `Empty titleEn at Art ${art.article}`);
  assert(art.textNe.trim().length > 0, `Empty textNe at Art ${art.article}`);
  assert(art.textEn.trim().length > 0, `Empty textEn at Art ${art.article}`);
  assert(art.lawyerUseNe.trim().length > 0, `Empty lawyerUseNe at Art ${art.article}`);
  assert(art.whereToGoNe.trim().length > 0, `Empty whereToGoNe at Art ${art.article}`);
  for (const h of hindiTokens) {
    assert(!art.textNe.includes(h) && !art.lawyerUseNe.includes(h), `Hindi token "${h}" in Art ${art.article}`);
  }
  const partMeta = NEPAL_CONSTITUTION_PARTS[art.part - 1];
  assert(
    art.article >= partMeta.articleStart && art.article <= partMeta.articleEnd,
    `Art ${art.article} outside Part ${art.part} range ${partMeta.articleStart}-${partMeta.articleEnd}`
  );
}

// 4. Verify key constitutional landmark articles
assert(NEPAL_ARTICLE_MAP.get(1)?.titleEn.includes('Fundamental Law'), 'Art 1 check failed');
assert(NEPAL_ARTICLE_MAP.get(16)?.titleEn.includes('Dignity'), 'Art 16 check failed');
assert(NEPAL_ARTICLE_MAP.get(18)?.titleEn.includes('Equality'), 'Art 18 check failed');
assert(NEPAL_ARTICLE_MAP.get(20)?.titleEn.includes('Justice'), 'Art 20 check failed');
assert(NEPAL_ARTICLE_MAP.get(24)?.titleEn.includes('Untouchability'), 'Art 24 check failed');
assert(NEPAL_ARTICLE_MAP.get(31)?.titleEn.includes('Education'), 'Art 31 check failed');
assert(NEPAL_ARTICLE_MAP.get(35)?.titleEn.includes('Health'), 'Art 35 check failed');
assert(NEPAL_ARTICLE_MAP.get(38)?.titleEn.includes('Women'), 'Art 38 check failed');
assert(NEPAL_ARTICLE_MAP.get(46)?.titleEn.includes('Constitutional Remedies'), 'Art 46 check failed');
assert(NEPAL_ARTICLE_MAP.get(133)?.titleEn.includes('Supreme Court'), 'Art 133 check failed');
assert(NEPAL_ARTICLE_MAP.get(144)?.titleEn.includes('High Courts'), 'Art 144 check failed');
assert(NEPAL_ARTICLE_MAP.get(217)?.titleEn.includes('Judicial Committee'), 'Art 217 check failed');
assert(NEPAL_ARTICLE_MAP.get(273)?.titleEn.includes('Emergency'), 'Art 273 check failed');
assert(NEPAL_ARTICLE_MAP.get(274)?.titleEn.includes('Amendment'), 'Art 274 check failed');
assert(NEPAL_ARTICLE_MAP.get(308)?.titleEn.includes('Repeal'), 'Art 308 check failed');

// 5. Verify Lawyer Problem Guides & Smart Search
assert(NEPAL_LEGAL_PROBLEM_GUIDES.length >= 15, 'Expected >= 15 legal problem guides');
const q1 = searchConstitutionArticles('धारा १३३');
assert(q1.length > 0 && q1[0].article.article === 133, 'Search "धारा १३३" should rank Art 133 first');
const q2 = searchConstitutionArticles('police pakdyo');
assert(q2.some((r) => r.article.article === 20), 'Search "police pakdyo" should return Art 20');
const q3 = searchConstitutionArticles('nagarikta');
assert(q3.some((r) => r.article.article === 10 || r.article.article === 11), 'Search "nagarikta" should return Art 10/11');
const p1 = searchLegalProblems('talab');
assert(p1.length > 0 && p1[0].id === 'salary-unpaid', 'Problem search "talab" should match salary-unpaid');

console.log(
  `ALL NEPAL SAMBIDHAN TESTS PASSED: ${NEPAL_CONSTITUTION_PARTS.length} Parts, ` +
    `${NEPAL_CONSTITUTION_ARTICLES.length} Articles (1–308), ` +
    `${NEPAL_CONSTITUTION_SCHEDULES.length} Schedules, ` +
    `${NEPAL_LEGAL_PROBLEM_GUIDES.length} Lawyer Problem Guides, zero Hindi tokens, all searches verified.`
);
