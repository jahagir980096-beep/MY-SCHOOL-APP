import {
  NEPAL_CONSTITUTION_META,
  NEPAL_CONSTITUTION_PARTS,
  NEPAL_CONSTITUTION_SCHEDULES,
  NEPAL_PREAMBLE,
} from './nepalSambidhanMeta';
import { NEPAL_CONSTITUTION_ARTICLES_A } from './nepalSambidhanPartA';
import { NEPAL_CONSTITUTION_ARTICLES_B } from './nepalSambidhanPartB';
import { NEPAL_CONSTITUTION_ARTICLES_C } from './nepalSambidhanPartC';
import { NEPAL_LEGAL_PROBLEM_GUIDES } from './nepalSambidhanProblems';
import type {
  ConstitutionArticle,
  ConstitutionPart,
  ConstitutionSearchResult,
  LegalProblemGuide,
} from './nepalSambidhanTypes';

export {
  NEPAL_CONSTITUTION_META,
  NEPAL_CONSTITUTION_PARTS,
  NEPAL_CONSTITUTION_SCHEDULES,
  NEPAL_LEGAL_PROBLEM_GUIDES,
  NEPAL_PREAMBLE,
};

export const NEPAL_CONSTITUTION_ARTICLES: ConstitutionArticle[] = [
  ...NEPAL_CONSTITUTION_ARTICLES_A,
  ...NEPAL_CONSTITUTION_ARTICLES_B,
  ...NEPAL_CONSTITUTION_ARTICLES_C,
].sort((a, b) => a.article - b.article);

export const NEPAL_ARTICLE_MAP = new Map<number, ConstitutionArticle>(
  NEPAL_CONSTITUTION_ARTICLES.map((a) => [a.article, a])
);

export const NEPAL_PART_MAP = new Map<number, ConstitutionPart>(
  NEPAL_CONSTITUTION_PARTS.map((p) => [p.part, p])
);

export function toNepaliDigits(value: number | string): string {
  const map: Record<string, string> = {
    '0': '०', '1': '१', '2': '२', '3': '३', '4': '४',
    '5': '५', '6': '६', '7': '७', '8': '८', '9': '९',
  };
  return String(value).replace(/[0-9]/g, (d) => map[d] || d);
}

export function normalizeDigits(raw: string): string {
  const devMap: Record<string, string> = {
    '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
    '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  };
  return raw.replace(/[०-९]/g, (ch) => devMap[ch] || ch);
}

export function formatArticleCopyText(art: ConstitutionArticle): string {
  const part = NEPAL_PART_MAP.get(art.part);
  const partLine = part ? `भाग ${toNepaliDigits(part.part)}: ${part.titleNe} (${part.titleEn})` : `भाग ${art.part}`;
  const lines = [
    `नेपालको संविधान (२०७२) — धारा ${toNepaliDigits(art.article)} (${art.article})`,
    partLine,
    `शीर्षक: ${art.titleNe} | ${art.titleEn}`,
    '',
    `नेपाली: ${art.textNe}`,
    `English: ${art.textEn}`,
    '',
    `वकिलले कसरी प्रयोग गर्छन्: ${art.lawyerUseNe}`,
    `कहाँ जाने: ${art.whereToGoNe}`,
  ];
  if (art.remedyNe) lines.push(`उपाय / रिट: ${art.remedyNe}`);
  return lines.join('\n');
}

export function searchConstitutionArticles(query: string): ConstitutionSearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const normalized = normalizeDigits(trimmed.toLowerCase());
  const numMatch = normalized.match(/^(?:dhara|article|art|धारा|दफा)?\s*(\d{1,3})$/i);
  const embeddedNum = normalized.match(/(?:dhara|article|art|धारा)\s*(\d{1,3})/i);
  const exactArtNum = numMatch ? Number(numMatch[1]) : embeddedNum ? Number(embeddedNum[1]) : null;

  const tokens = normalized
    .split(/[\s,।?!|;/\\\-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !['dhara', 'article', 'art', 'malai', 'bhayo', 'k', 'ke', 'garne', 'ko', 'le', 'ma', 'ra', 'yo', 'tyo'].includes(t));

  // Find articles boosted by matching problem guides
  const problemBoostMap = new Map<number, string>();
  for (const guide of NEPAL_LEGAL_PROBLEM_GUIDES) {
    const hay = `${guide.problemNe} ${guide.problemEn} ${guide.category} ${guide.situationKeywords.join(' ')}`.toLowerCase();
    const matched = tokens.some((tok) => hay.includes(tok)) || hay.includes(normalized);
    if (matched) {
      for (const artNo of guide.primaryArticles) {
        if (!problemBoostMap.has(artNo)) {
          problemBoostMap.set(artNo, guide.category);
        }
      }
    }
  }

  const results: ConstitutionSearchResult[] = [];
  for (const article of NEPAL_CONSTITUTION_ARTICLES) {
    let score = 0;
    let reason = '';

    if (exactArtNum !== null && article.article === exactArtNum) {
      score += 200;
      reason = `धारा ${toNepaliDigits(article.article)} (सटीक मेल)`;
    }

    const titleHay = `${article.titleNe} ${article.titleEn}`.toLowerCase();
    const textHay = `${article.textNe} ${article.textEn} ${article.lawyerUseNe} ${article.whereToGoNe} ${article.remedyNe || ''}`.toLowerCase();
    const kwHay = article.keywords.join(' ').toLowerCase();

    if (titleHay.includes(normalized)) {
      score += 90;
      reason = reason || 'शीर्षक मेल';
    }
    if (kwHay.includes(normalized)) {
      score += 80;
      reason = reason || 'मुख्य शब्द मेल';
    }
    if (textHay.includes(normalized)) {
      score += 45;
      reason = reason || 'धाराको पाठ/व्याख्या मेल';
    }

    let tokenHits = 0;
    for (const tok of tokens) {
      if (kwHay.includes(tok)) {
        score += 32;
        tokenHits++;
      } else if (titleHay.includes(tok)) {
        score += 28;
        tokenHits++;
      } else if (textHay.includes(tok)) {
        score += 12;
        tokenHits++;
      }
    }
    if (tokenHits > 0 && !reason) {
      reason = `${toNepaliDigits(tokenHits)} शब्द मेल`;
    }

    const boostCat = problemBoostMap.get(article.article);
    if (boostCat) {
      score += 40;
      if (!reason) reason = `समस्या गाइड: ${boostCat}`;
    }

    if (score > 0) {
      results.push({ article, score, matchReason: reason });
    }
  }

  return results.sort((a, b) => b.score - a.score || a.article.article - b.article.article);
}

export function searchLegalProblems(query: string): LegalProblemGuide[] {
  const trimmed = query.trim();
  if (!trimmed) return NEPAL_LEGAL_PROBLEM_GUIDES;

  const normalized = normalizeDigits(trimmed.toLowerCase());
  const tokens = normalized
    .split(/[\s,।?!|;/\\\-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  return NEPAL_LEGAL_PROBLEM_GUIDES
    .map((g) => {
      const hay = `${g.category} ${g.problemNe} ${g.problemEn} ${g.relatedLawsNe} ${g.writOrActionNe} ${g.situationKeywords.join(' ')} ${g.primaryArticles.join(' ')}`.toLowerCase();
      let score = 0;
      if (hay.includes(normalized)) score += 60;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 18;
      }
      return { g, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.g);
}
