import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { CvDesign, CvDocument, CvPhoto, Language, SectionId } from '../models/cv.models';
import { PhotoFrameComponent } from '../photo-frame/photo-frame.component';
import { SECTION_TITLES, joinPresent, toHref } from '../utils/cv-labels';

const PX_PER_MM = 96 / 25.4;
const PAGE_HEIGHT = 297 * PX_PER_MM;

@Component({
  selector: 'app-cv-sheet',
  imports: [PhotoFrameComponent],
  templateUrl: './cv-sheet.component.html',
  styleUrl: './cv-sheet.component.scss',
  host: {
    '[class]': '"tpl-" + design().templateId + " density-" + design().density',
    '[style.--accent]': 'design().accent',
    '[attr.lang]': 'language()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CvSheetComponent {
  readonly cv = input.required<CvDocument>();
  readonly design = input.required<CvDesign>();
  readonly photo = input<CvPhoto | null>(null);
  readonly language = input<Language>('es');
  readonly order = input.required<SectionId[]>();
  readonly sectionPicked = output<SectionId>();

  protected readonly titles = computed(() => SECTION_TITLES[this.language()]);
  protected readonly join = joinPresent;
  protected readonly href = toHref;
  private readonly contentHeight = signal(0);
  private readonly padding = signal(0);

  /** Aproximado: el navegador puede mover un bloque entero a la página siguiente. */
  readonly pages = computed(() => {
    const usable = PAGE_HEIGHT - 2 * this.padding();
    return Math.max(1, Math.ceil((this.contentHeight() - 4) / usable));
  });
  protected readonly pageBreaks = computed(() =>
    Array.from(
      { length: this.pages() - 1 },
      (_, i) => this.padding() + (i + 1) * (PAGE_HEIGHT - 2 * this.padding()),
    ),
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const content = host.querySelector('article')!;
      const observer = new ResizeObserver(() => {
        this.padding.set(parseFloat(getComputedStyle(host).paddingTop));
        this.contentHeight.set(content.offsetHeight);
      });
      observer.observe(content);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected displayUrl(url: string): string {
    return url.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/$/, '');
  }
}
