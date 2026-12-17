import { CvDocument, Language, SectionId } from '../models/cv.models';
import { SECTION_TITLES, joinPresent, toHref } from './cv-labels';

const SPECIAL: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
};

const tex = (text: string) =>
  text.replace(/[\\~^]|[&%$#_{}]/g, (c) => SPECIAL[c] ?? `\\${c}`).replace(/\n+/g, '\n\n');

const link = (url: string) => {
  const target = encodeURI(decodeURISafe(toHref(url))).replace(/[%#]/g, '\\$&');
  return `\\href{${target}}{${tex(url.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/$/, ''))}}`;
};

function decodeURISafe(url: string): string {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}

/** Documento completo para XeLaTeX, con el aspecto clásico de los CV de Overleaf. */
export function cvToLatex(cv: CvDocument, language: Language, order: SectionId[]): string {
  const titles = SECTION_TITLES[language];
  const { contact } = cv;
  const section = (title: string, body: string) =>
    body.trim() ? `\\section{${tex(title)}}\n${body}` : '';
  const row = (left: string, right: string) =>
    left || right ? `${left}${right && ` \\hfill ${right}`}\\par` : '';
  const bullets = (items: string[]) => {
    const present = items.filter((item) => item.trim());
    return present.length
      ? `\\begin{itemize}\n${present.map((item) => `  \\item ${tex(item)}`).join('\n')}\n\\end{itemize}`
      : '';
  };
  const entry = (...lines: string[]) => joinPresent(lines, '\n');
  const bold = (text: string) => text && `\\textbf{${tex(text)}}`;
  const italic = (text: string) => text && `\\textit{${tex(text)}}`;
  const dates = (start: string, end: string) => tex(joinPresent([start, end], ' – '));
  const entries = (items: string[]) => items.join('\n\\medskip\n');

  const sections: Record<SectionId, () => string> = {
    contact: () => '',
    summary: () => section(titles.summary, tex(cv.summary)),
    experience: () =>
      section(
        titles.experience,
        entries(
          cv.experience.map((job) =>
            entry(
              row(bold(job.role), dates(job.start, job.end)),
              row(italic(job.company), italic(job.location)),
              bullets(job.bullets),
            ),
          ),
        ),
      ),
    projects: () =>
      section(
        titles.projects,
        entries(
          cv.projects.map((p) =>
            entry(
              row(bold(p.name), p.url && link(p.url)),
              p.description && `${tex(p.description)}\\par`,
              row(italic(p.tech.join(', ')), ''),
            ),
          ),
        ),
      ),
    education: () =>
      section(
        titles.education,
        entries(
          cv.education.map((e) =>
            entry(
              row(bold(e.degree), dates(e.start, e.end)),
              row(italic(e.institution), ''),
              e.details && `${tex(e.details)}\\par`,
            ),
          ),
        ),
      ),
    skills: () =>
      section(
        titles.skills,
        cv.skills
          .map((g) => joinPresent([bold(g.name), tex(g.items.join(', '))], ': ') + '\\par')
          .join('\n'),
      ),
    languages: () =>
      section(
        titles.languages,
        tex(cv.languages.map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(', ')),
      ),
    extras: () =>
      joinPresent(
        cv.extras.map((extra) => section(extra.title, bullets(extra.items))),
        '\n\n',
      ),
  };

  const details = [
    contact.phone && tex(contact.phone),
    contact.email &&
      `\\href{mailto:${contact.email.replace(/[%#]/g, '\\$&')}}{${tex(contact.email)}}`,
    contact.location && tex(contact.location),
    ...contact.links.filter((l) => l.url).map((l) => link(l.url)),
  ];

  return `\\documentclass[a4paper,10pt]{article}
\\usepackage[margin=1.6cm]{geometry}
\\usepackage{fontspec} % Compilar con XeLaTeX
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\titleformat{\\section}{\\large\\scshape}{}{0em}{}[\\titlerule]
\\titlespacing*{\\section}{0pt}{9pt}{5pt}
\\setlist[itemize]{leftmargin=1.4em, itemsep=1pt, topsep=2pt, parsep=0pt}

\\begin{document}
\\begin{center}
  {\\Huge\\scshape ${tex(contact.fullName)}}\\\\[4pt]
  ${contact.headline ? `${tex(contact.headline)}\\\\[2pt]` : ''}
  {\\small ${joinPresent(details, ' \\textbar{} ')}}
\\end{center}

${joinPresent(
  order.map((id) => sections[id]()),
  '\n\n',
)}
\\end{document}
`;
}

/** API pública de Overleaf: crea un proyecto con el documento en una pestaña nueva. */
export function openInOverleaf(source: string): void {
  const form = document.createElement('form');
  form.action = 'https://www.overleaf.com/docs';
  form.method = 'post';
  form.target = '_blank';
  for (const [name, value] of [
    ['encoded_snip', encodeURIComponent(source)],
    ['engine', 'xelatex'],
    ['snip_name', 'cv.tex'],
  ]) {
    const field = document.createElement('input');
    field.type = 'hidden';
    field.name = name;
    field.value = value;
    form.append(field);
  }
  document.body.append(form);
  form.submit();
  form.remove();
}
