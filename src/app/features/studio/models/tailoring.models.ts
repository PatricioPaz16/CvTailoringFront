import { CvDocument, Language, TemplateId } from './cv.models';

export interface ExtractedDocument {
  fileName: string;
  text: string;
  cv: CvDocument | null;
}

export interface TailoringRequest {
  offerText: string;
  cvText: string;
  cv?: CvDocument;
  language: Language | 'auto';
}

export interface OfferKeyword {
  term: string;
  aliases: string[];
  related?: string[];
  kind: 'hard' | 'soft';
  importance: 'required' | 'preferred';
}

export type Seniority =
  | 'intern'
  | 'junior'
  | 'mid'
  | 'senior'
  | 'lead'
  | 'executive'
  | 'unspecified';

export interface OfferAnalysis {
  title: string;
  company: string;
  seniority: Seniority;
  sector: string;
  responsibilities: string[];
  keywords: OfferKeyword[];
}

export interface AtsCategory {
  id: 'keywords' | 'sections' | 'impact' | 'format';
  label: string;
  score: number;
  max: number;
  detail: string;
}

export interface AtsSuggestion {
  severity: 'high' | 'medium' | 'low';
  message: string;
}

export interface AtsReport {
  score: number;
  categories: AtsCategory[];
  matched: string[];
  missingRequired: string[];
  missingPreferred: string[];
  suggestions: AtsSuggestion[];
}

export interface TemplateRecommendation {
  templateId: TemplateId;
  reason: string;
  showPhoto: boolean;
  photoReason: string;
}

export interface TailoringResponse {
  language: Language;
  offer: OfferAnalysis;
  cv: CvDocument;
  ats: { before: AtsReport; after: AtsReport };
  recommendation: TemplateRecommendation;
  changes: string[];
  discarded: string[];
  engine: { mode: 'ai' | 'rules'; model: string | null; notice: string | null };
}
