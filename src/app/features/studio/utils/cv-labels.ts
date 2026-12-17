import { Language, SectionId } from '../models/cv.models';

type TitledSection = Exclude<SectionId, 'contact' | 'extras'>;

/** Títulos convencionales: un ATS los reconoce sin interpretar. */
export const SECTION_TITLES: Record<Language, Record<TitledSection, string>> = {
  es: {
    summary: 'Resumen profesional',
    experience: 'Experiencia',
    projects: 'Proyectos',
    education: 'Educación',
    skills: 'Habilidades',
    languages: 'Idiomas',
  },
  en: {
    summary: 'Professional Summary',
    experience: 'Experience',
    projects: 'Projects',
    education: 'Education',
    skills: 'Skills',
    languages: 'Languages',
  },
};

/** Sin protocolo, el navegador lo trataría como una ruta de esta misma web. */
export function toHref(url: string): string {
  return /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}`;
}

export function joinPresent(parts: string[], separator: string): string {
  return parts.filter((part) => part.trim()).join(separator);
}

/** Término completo: "Java" no está en "JavaScript". */
export function hasTerm(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\d])${escaped}(?![\\p{L}\\d+#])`, 'iu').test(text);
}
