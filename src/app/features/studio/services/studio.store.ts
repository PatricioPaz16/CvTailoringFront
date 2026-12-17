import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, debounceTime, finalize, switchMap } from 'rxjs';

import { CvDesign, CvDocument, CvPhoto, EMPTY_CV, Language, SectionId } from '../models/cv.models';
import { TEMPLATES } from '../models/design.options';
import { AtsReport, TailoringResponse } from '../models/tailoring.models';
import { hasTerm } from '../utils/cv-labels';
import { TailoringApiService } from './tailoring-api.service';

const STORAGE_KEY = 'cv-studio';
const MIN_LENGTH = 80;

export interface SourceInput {
  offerText: string;
  cvText: string;
  cvFileName: string;
  /** Solo si el CV se importó desde un JSON de la app y no se editó su texto. */
  cv: CvDocument | null;
  language: Language | 'auto';
  apiKey: string;
}

type TailoringResult = Omit<TailoringResponse, 'cv' | 'ats'> & { scoreBefore: number };

interface Snapshot {
  input: SourceInput;
  cv: CvDocument;
  design: CvDesign;
  photo: CvPhoto | null;
  result: TailoringResult | null;
  ats: AtsReport | null;
}

/** Estado completo de la sesión. Vive en la pestaña y desaparece al cerrarla. */
@Injectable({ providedIn: 'root' })
export class StudioStore {
  private readonly api = inject(TailoringApiService);
  private readonly saved = this.restore();

  readonly input = signal<SourceInput>(
    this.saved?.input ?? {
      offerText: '',
      cvText: '',
      cvFileName: '',
      cv: null,
      language: 'auto',
      apiKey: '',
    },
  );
  readonly cv = signal<CvDocument>(this.saved?.cv ?? EMPTY_CV);
  readonly design = signal<CvDesign>(
    this.saved?.design ?? { templateId: 'corporate', accent: '#1b1f24', density: 'normal' },
  );
  readonly photo = signal<CvPhoto | null>(this.saved?.photo ?? null);
  readonly result = signal<TailoringResult | null>(this.saved?.result ?? null);
  readonly ats = signal<AtsReport | null>(this.saved?.ats ?? null);

  readonly busy = signal<'offer' | 'cv' | 'tailoring' | null>(null);
  readonly error = signal('');
  /** Hay ediciones manuales que una nueva adaptación reemplazaría. */
  readonly edited = signal(false);
  readonly activeSection = signal<SectionId | null>('contact');

  readonly language = computed<Language>(() => {
    const { language } = this.input();
    return this.result()?.language ?? (language === 'auto' ? 'es' : language);
  });
  readonly template = computed(
    () => TEMPLATES.find((t) => t.id === this.design().templateId) ?? TEMPLATES[0],
  );
  readonly isEmpty = computed(() => JSON.stringify(this.cv()) === JSON.stringify(EMPTY_CV));
  readonly missingInput = computed(() => {
    const { offerText, cvText } = this.input();
    const missing = [
      offerText.trim().length < MIN_LENGTH && 'la oferta completa',
      cvText.trim().length < MIN_LENGTH && 'tu CV',
    ].filter(Boolean);
    return missing.length ? `Falta ${missing.join(' y ')}.` : '';
  });

  private readonly scoreInput = computed(() => ({
    cv: this.cv(),
    keywords: this.result()?.offer.keywords,
  }));

  constructor() {
    effect(() => this.save());

    toObservable(this.scoreInput)
      .pipe(
        debounceTime(700),
        switchMap(({ cv, keywords }) =>
          keywords ? this.api.score(cv, keywords).pipe(catchError(() => EMPTY)) : EMPTY,
        ),
        takeUntilDestroyed(),
      )
      .subscribe((report) => this.ats.set(report));
  }

  patchInput(patch: Partial<SourceInput>): void {
    this.input.update((input) => ({ ...input, ...patch }));
  }

  /** `change` recibe una copia, así que puede modificarla directamente. */
  edit(change: (draft: CvDocument) => void): void {
    const draft = structuredClone(this.cv());
    change(draft);
    this.cv.set(draft);
    this.edited.set(true);
  }

  /** Agrega una habilidad confirmada por la persona, junto a `near` si ya figura. */
  addSkill(term: string, near = ''): void {
    const add = (cv: CvDocument) => {
      const group = near && cv.skills.find((g) => g.items.some((item) => hasTerm(item, near)));
      if (group) {
        group.items.splice(group.items.findIndex((item) => hasTerm(item, near)) + 1, 0, term);
      } else if (cv.skills.length) {
        cv.skills[cv.skills.length - 1].items.push(term);
      } else {
        cv.skills.push({ name: '', items: [term] });
      }
    };
    this.edit(add);
    // También al origen: si no, la próxima adaptación la descartaría por falta de respaldo.
    const { cvText, cv } = this.input();
    const source = structuredClone(cv);
    if (source) add(source);
    this.patchInput({ cvText: `${cvText.trimEnd()}\nTambién manejo: ${term}`, cv: source });
  }

  patchDesign(patch: Partial<CvDesign>): void {
    this.design.update((design) => ({ ...design, ...patch }));
  }

  patchPhoto(patch: Partial<CvPhoto>): void {
    this.photo.update((photo) => photo && { ...photo, ...patch });
  }

  importFile(target: 'offer' | 'cv', file: File): void {
    this.start(target);
    this.api
      .extract(file)
      .pipe(finalize(() => this.busy.set(null)))
      .subscribe({
        next: ({ text, fileName, cv }) => {
          if (target === 'offer') {
            this.patchInput({ offerText: text });
            return;
          }
          this.patchInput({ cvText: text, cvFileName: fileName, cv });
          if (cv) {
            this.cv.set(cv);
            this.edited.set(false);
          }
        },
        error: (error: HttpErrorResponse) => this.fail(error),
      });
  }

  tailor(): void {
    const { offerText, cvText, cv, language, apiKey } = this.input();
    this.start('tailoring');
    this.api
      .tailor({ offerText, cvText, language, ...(cv && { cv }) }, apiKey.trim())
      .pipe(finalize(() => this.busy.set(null)))
      .subscribe({
        next: ({ cv: tailored, ats, ...result }) => {
          this.cv.set(tailored);
          this.ats.set(ats.after);
          this.result.set({ ...result, scoreBefore: ats.before.score });
          this.edited.set(false);
          this.patchDesign({ templateId: result.recommendation.templateId });
          this.patchPhoto({ visible: result.recommendation.showPhoto });
        },
        error: (error: HttpErrorResponse) => this.fail(error),
      });
  }

  reset(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    location.reload();
  }

  private start(task: 'offer' | 'cv' | 'tailoring'): void {
    this.error.set('');
    this.busy.set(task);
  }

  private fail(error: HttpErrorResponse): void {
    const message: unknown = error.error?.message;
    if (error.status === 0) {
      this.error.set('No hay conexión con la API. Comprueba que el backend esté en marcha.');
    } else if (error.status === 413 && message === 'File too large') {
      this.error.set('El archivo supera los 5 MB.');
    } else {
      this.error.set(
        Array.isArray(message)
          ? message.join(' ')
          : typeof message === 'string'
            ? message
            : 'Algo falló en el servidor. Inténtalo de nuevo.',
      );
    }
  }

  private save(): void {
    const snapshot: Snapshot = {
      input: this.input(),
      cv: this.cv(),
      design: this.design(),
      photo: this.photo(),
      result: this.result(),
      ats: this.ats(),
    };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Sin espacio o modo privado: la sesión sigue funcionando en memoria.
    }
  }

  private restore(): Snapshot | null {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Snapshot | null;
    } catch {
      return null;
    }
  }
}
