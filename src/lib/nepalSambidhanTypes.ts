export interface ConstitutionPart {
  part: number;
  titleNe: string;
  titleEn: string;
  articleStart: number;
  articleEnd: number;
  summaryNe: string;
}

export interface ConstitutionArticle {
  article: number;
  part: number;
  titleNe: string;
  titleEn: string;
  textNe: string;
  textEn: string;
  lawyerUseNe: string;
  whereToGoNe: string;
  remedyNe?: string;
  keywords: string[];
}

export interface ConstitutionSchedule {
  schedule: number;
  titleNe: string;
  titleEn: string;
  relatedArticles: string;
  summaryNe: string;
  summaryEn: string;
  itemsNe: string[];
}

export interface LegalProblemGuide {
  id: string;
  category: string;
  problemNe: string;
  problemEn: string;
  situationKeywords: string[];
  primaryArticles: number[];
  relatedLawsNe: string;
  writOrActionNe: string;
  whereToGoNe: string;
  stepsNe: string[];
  urgency: 'high' | 'medium' | 'normal';
}

export interface ConstitutionSearchResult {
  article: ConstitutionArticle;
  score: number;
  matchReason: string;
}
