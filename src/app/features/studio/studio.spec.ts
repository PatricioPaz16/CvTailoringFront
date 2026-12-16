import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ListFieldComponent } from './list-field/list-field.component';
import { CvDocument, EMPTY_CV } from './models/cv.models';
import { TEMPLATES } from './models/design.options';
import { StudioStore } from './services/studio.store';
import { cvToText, exportName } from './utils/cv-export';
import { toHref } from './utils/cv-labels';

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
