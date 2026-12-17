export type Language = 'es' | 'en';
export type TemplateId = 'corporate' | 'technical' | 'contemporary' | 'latex';
export type Density = 'compact' | 'normal' | 'relaxed';

export interface CvLink {
  label: string;
  url: string;
}

export interface CvContact {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: CvLink[];
}

export interface CvExperience {
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  bullets: string[];
}

export interface CvProject {
  name: string;
  url: string;
  description: string;
  tech: string[];
}

export interface CvEducation {
  degree: string;
  institution: string;
  start: string;
  end: string;
  details: string;
}

export interface CvSkillGroup {
  name: string;
  items: string[];
}

export interface CvLanguage {
  name: string;
  level: string;
}

export interface CvExtraSection {
  title: string;
  items: string[];
}

export interface CvDocument {
  contact: CvContact;
  summary: string;
  experience: CvExperience[];
  projects: CvProject[];
  education: CvEducation[];
  skills: CvSkillGroup[];
  languages: CvLanguage[];
  extras: CvExtraSection[];
}

export type SectionId = keyof CvDocument;

export interface CvDesign {
  templateId: TemplateId;
  accent: string;
  density: Density;
}

/** Encuadre no destructivo: la imagen original se conserva y solo cambia la vista. */
export interface CvPhoto {
  src: string;
  /** La foto subida, si `src` es la versión formal. */
  original?: string;
  visible: boolean;
  zoom: number;
  x: number;
  y: number;
}

export const EMPTY_CV: CvDocument = {
  contact: { fullName: '', headline: '', email: '', phone: '', location: '', links: [] },
  summary: '',
  experience: [],
  projects: [],
  education: [],
  skills: [],
  languages: [],
  extras: [],
};
