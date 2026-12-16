import { CvDocument, Language, SectionId } from '../models/cv.models';
import { joinPresent, SECTION_TITLES } from './cv-labels';

export function cvToText(cv: CvDocument, language: Language, order: SectionId[]): string {
  const titles = SECTION_TITLES[language];
  const { contact } = cv;
  const block = (title: string, body: string) =>
    body.trim() ? `${title.toUpperCase()}\n${body}` : '';
  const bullets = (items: string[]) => items.filter(Boolean).map((item) => `• ${item}`);
  const lines = (parts: string[]) => joinPresent(parts, '\n');

  const sections: Record<SectionId, () => string> = {
    contact: () => '',
    summary: () => block(titles.summary, cv.summary),
    experience: () =>
      block(
        titles.experience,
        cv.experience
          .map((job) =>
            lines([
              joinPresent([job.role, job.company, job.location], ' | '),
              joinPresent([job.start, job.end], ' - '),
              ...bullets(job.bullets),
            ]),
          )
          .join('\n\n'),
      ),
    projects: () =>
      block(
        titles.projects,
        cv.projects
          .map((p) =>
            lines([joinPresent([p.name, p.url], ' | '), p.description, p.tech.join(', ')]),
          )
          .join('\n\n'),
      ),
    education: () =>
      block(
        titles.education,
        cv.education
          .map((e) =>
            lines([
              joinPresent([e.degree, e.institution], ' | '),
              joinPresent([e.start, e.end], ' - '),
              e.details,
            ]),
          )
          .join('\n\n'),
      ),
    skills: () =>
      block(
        titles.skills,
        cv.skills.map((g) => joinPresent([g.name, g.items.join(', ')], ': ')).join('\n'),
      ),
    languages: () =>
      block(
        titles.languages,
        cv.languages.map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(', '),
      ),
    extras: () =>
      joinPresent(
        cv.extras.map((extra) => block(extra.title, bullets(extra.items).join('\n'))),
        '\n\n',
      ),
  };

  const header = lines([
    contact.fullName,
    contact.headline,
    joinPresent(
      [contact.email, contact.phone, contact.location, ...contact.links.map((l) => l.url)],
      ' | ',
    ),
  ]);
  return joinPresent([header, ...order.map((id) => sections[id]())], '\n\n') + '\n';
}

export function exportName(cv: CvDocument, offerTitle: string): string {
  const name = joinPresent(['CV', cv.contact.fullName, offerTitle], ' - ');
  return name
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 120)
    .trim();
}

export function downloadFile(content: string, fileName: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
