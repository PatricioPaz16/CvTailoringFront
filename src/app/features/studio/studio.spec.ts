import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ListFieldComponent } from './list-field/list-field.component';
import { CvDocument, EMPTY_CV } from './models/cv.models';
import { TEMPLATES } from './models/design.options';
import { StudioStore } from './services/studio.store';
import { cvToText, exportName } from './utils/cv-export';
import { hasTerm, toHref } from './utils/cv-labels';
import { cvToLatex } from './utils/cv-latex';
import { portraitCrop } from './utils/formal-photo';

const cv: CvDocument = {
  ...EMPTY_CV,
  contact: { ...EMPTY_CV.contact, fullName: 'Ana / Demo', email: 'ana@example.com' },
  skills: [{ name: 'Backend', items: ['NestJS', 'SQL'] }],
  experience: [
    {
      role: 'Dev',
      company: 'Demo',
      location: '',
      start: '2020',
      end: '',
      bullets: ['Hice X.', ''],
    },
  ],
};

describe('cv export', () => {
  it('follows the template order and skips empty parts', () => {
    const text = cvToText(cv, 'en', TEMPLATES[1].sections);
    expect(text.indexOf('SKILLS')).toBeLessThan(text.indexOf('EXPERIENCE'));
    expect(text).toContain('Dev | Demo\n2020\n• Hice X.');
    expect(text).not.toMatch(/PROJECTS|•\s*$/m);
  });

  it('completes links without protocol', () => {
    expect(toHref('linkedin.com/in/ana')).toBe('https://linkedin.com/in/ana');
    expect(toHref('http://ana.dev')).toBe('http://ana.dev');
  });

  it('writes LaTeX with every special character escaped', () => {
    const source = cvToLatex(
      {
        ...cv,
        summary: 'Subí 20% en C# & R_D {a\\b} ~$5^2',
        contact: { ...cv.contact, links: [{ label: '', url: 'ana.dev/a%20b#x_y' }] },
      },
      'es',
      TEMPLATES[3].sections,
    );
    expect(source).toContain(
      'Subí 20\\% en C\\# \\& R\\_D \\{a\\textbackslash{}b\\} \\textasciitilde{}\\$5\\textasciicircum{}2',
    );
    expect(source).toContain('\\href{https://ana.dev/a\\%20b\\#x_y}');
    expect(source.match(/\\begin\{/g)).toHaveLength(source.match(/\\end\{/g)!.length);
  });

  it('matches whole terms only', () => {
    expect(hasTerm('JavaScript y C#', 'Java')).toBe(false);
    expect(hasTerm('JavaScript y C#', 'c#')).toBe(true);
  });

  it('keeps the portrait crop inside the photo', () => {
    const image = { width: 400, height: 500 };
    const crop = portraitCrop({ originX: 320, originY: 10, width: 70, height: 70 }, image);
    expect(crop.width / crop.height).toBeCloseTo(0.8);
    expect(crop.x + crop.width).toBeLessThanOrEqual(400);
    expect(crop.y).toBe(0);
    const face = { originX: 150, originY: 150, width: 100, height: 100 };
    expect(portraitCrop(face, image, 0.6).height).toBeLessThan(portraitCrop(face, image).height);
  });

  it('builds a valid file name', () => {
    expect(exportName(cv, 'Full Stack: Senior')).toBe('CV - Ana Demo - Full Stack Senior');
  });
});

describe('StudioStore', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('edits a copy and leaves the previous document untouched', () => {
    const store = TestBed.inject(StudioStore);
    store.edit((draft) => draft.contact.links.push({ label: 'Web', url: '' }));
    expect(store.cv().contact.links).toHaveLength(1);
    expect(EMPTY_CV.contact.links).toHaveLength(0);
    expect(store.edited()).toBe(true);
  });

  it('adds a confirmed skill next to its sibling and to the source text', () => {
    const store = TestBed.inject(StudioStore);
    store.cv.set(cv);
    store.addSkill('PostgreSQL', 'SQL');
    store.addSkill('Express', 'NestJS');
    expect(store.cv().skills[0].items).toEqual(['NestJS', 'Express', 'SQL', 'PostgreSQL']);
    expect(store.input().cvText).toContain('También manejo: PostgreSQL');
    expect(cv.skills[0].items).toHaveLength(2);
  });

  it('sends the key only as a header and reports server messages', () => {
    const store = TestBed.inject(StudioStore);
    const http = TestBed.inject(HttpTestingController);
    store.patchInput({ offerText: 'oferta', cvText: 'cv', apiKey: ' secret-key ' });
    store.tailor();
    const request = http.expectOne((r) => r.url.endsWith('/tailoring'));
    expect(request.request.headers.get('x-ai-key')).toBe('secret-key');
    expect(JSON.stringify(request.request.body)).not.toContain('secret-key');
    request.flush({ message: ['Oferta corta.'] }, { status: 400, statusText: 'Bad Request' });
    expect(store.error()).toBe('Oferta corta.');
    expect(store.busy()).toBeNull();
  });
});

describe('ListFieldComponent', () => {
  it('keeps a trailing comma while typing', async () => {
    const fixture = TestBed.createComponent(ListFieldComponent);
    fixture.componentRef.setInput('label', 'Skills');
    fixture.componentRef.setInput('items', ['React']);
    await fixture.whenStable();
    const area = (fixture.nativeElement as HTMLElement).querySelector('textarea')!;
    area.value = 'React, ';
    area.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(area.value).toBe('React, ');
    expect(fixture.componentInstance.items()).toEqual(['React']);
  });
});
