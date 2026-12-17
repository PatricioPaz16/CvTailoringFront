import { Density, SectionId, TemplateId } from './cv.models';

export interface TemplateOption {
  id: TemplateId;
  name: string;
  description: string;
  sections: SectionId[];
}

/** El orden de `sections` es el orden real del documento, también para un ATS. */
export const TEMPLATES: TemplateOption[] = [
  {
    id: 'corporate',
    name: 'Corporativa',
    description: 'Serif clásica. Finanzas, consultoría, sector público.',
    sections: ['summary', 'experience', 'education', 'projects', 'skills', 'languages', 'extras'],
  },
  {
    id: 'technical',
    name: 'Técnica',
    description: 'Densa, con el stack arriba. Ingeniería, datos, producto.',
    sections: ['summary', 'skills', 'experience', 'projects', 'education', 'languages', 'extras'],
  },
  {
    id: 'contemporary',
    name: 'Contemporánea',
    description: 'Títulos al margen. Startups, diseño, marketing.',
    sections: ['summary', 'experience', 'projects', 'skills', 'education', 'languages', 'extras'],
  },
  {
    id: 'latex',
    name: 'LaTeX',
    description: 'El clásico de Overleaf. Tecnología, ciencia, academia.',
    sections: ['summary', 'education', 'experience', 'projects', 'skills', 'languages', 'extras'],
  },
];

export const ACCENTS = [
  { name: 'Tinta', value: '#1b1f24' },
  { name: 'Azul marino', value: '#1d3f6e' },
  { name: 'Petróleo', value: '#0d5c5a' },
  { name: 'Verde bosque', value: '#2f5d3a' },
  { name: 'Burdeos', value: '#7a2436' },
];

export type PhotoStyle = 'formal' | 'semiformal' | 'custom' | 'backdrop';

export const PHOTO_STYLES: { id: PhotoStyle; name: string; description: string }[] = [
  { id: 'formal', name: 'Formal', description: 'Traje y corbata, con una oficina de fondo.' },
  { id: 'semiformal', name: 'Semiformal', description: 'Camisa y fondo blanco.' },
  { id: 'custom', name: 'Personalizado', description: 'Tú describes la ropa y el fondo.' },
  { id: 'backdrop', name: 'Solo el fondo', description: 'Tu misma ropa con fondo de estudio.' },
];

export const DENSITIES: { id: Density; name: string }[] = [
  { id: 'compact', name: 'Compacta' },
  { id: 'normal', name: 'Normal' },
  { id: 'relaxed', name: 'Amplia' },
];
