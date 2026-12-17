import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { AtsPanelComponent } from '../ats-panel/ats-panel.component';
import { ContentEditorComponent } from '../content-editor/content-editor.component';
import { CvSheetComponent } from '../cv-sheet/cv-sheet.component';
import { DesignPanelComponent } from '../design-panel/design-panel.component';
import { SectionId } from '../models/cv.models';
import { StudioStore } from '../services/studio.store';
import { SourcePanelComponent } from '../source-panel/source-panel.component';
import { cvToText, downloadFile, exportName } from '../utils/cv-export';
import { cvToLatex, openInOverleaf } from '../utils/cv-latex';

type Tab = 'source' | 'content' | 'design' | 'ats' | 'preview';

const SHEET_WIDTH = 794;

@Component({
  selector: 'app-studio-page',
  imports: [
    AtsPanelComponent,
    ContentEditorComponent,
    CvSheetComponent,
    DesignPanelComponent,
    SourcePanelComponent,
  ],
  templateUrl: './studio-page.component.html',
  styleUrl: './studio-page.component.scss',
  host: { '[attr.data-tab]': 'tab()', '(window:resize)': 'fitWidth()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudioPageComponent {
  protected readonly store = inject(StudioStore);
  private readonly desk = viewChild.required<ElementRef<HTMLElement>>('desk');

  /** `ats` y `preview` solo aparecen como pestaña cuando no caben como columna. */
  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'source', label: 'Origen' },
    { id: 'content', label: 'Contenido' },
    { id: 'design', label: 'Diseño' },
    { id: 'ats', label: 'Análisis' },
    { id: 'preview', label: 'Vista' },
  ];
  protected readonly tab = signal<Tab>('source');
  protected readonly zoom = signal(1);

  constructor() {
    afterNextRender(() => this.fitWidth());
  }

  protected fitWidth(): void {
    // En móvil el lienzo está oculto al inicio: se usa el ancho de la ventana.
    const width = this.desk().nativeElement.clientWidth || window.innerWidth;
    this.zoom.set(Math.min(1, Math.max(0.35, (width - 48) / SHEET_WIDTH)));
  }

  protected changeZoom(step: number): void {
    this.zoom.update((zoom) => Math.min(2, Math.max(0.35, Math.round((zoom + step) * 10) / 10)));
  }

  protected openSection(section: SectionId): void {
    this.store.activeSection.set(section);
    this.tab.set('content');
  }

  protected exportPdf(): void {
    // El navegador propone el título del documento como nombre del PDF.
    const title = document.title;
    document.title = this.fileName();
    window.addEventListener('afterprint', () => (document.title = title), { once: true });
    window.print();
  }

  protected exportText(): void {
    const text = cvToText(this.store.cv(), this.store.language(), this.store.template().sections);
    downloadFile(text, `${this.fileName()}.txt`, 'text/plain');
  }

  protected exportOverleaf(): void {
    openInOverleaf(
      cvToLatex(this.store.cv(), this.store.language(), this.store.template().sections),
    );
  }

  protected exportJson(): void {
    const json = JSON.stringify(this.store.cv(), null, 2);
    downloadFile(json, `${this.fileName()}.json`, 'application/json');
  }

  protected reset(): void {
    if (
      confirm('Se borrarán la oferta, el CV, la foto y la API key de esta pestaña. ¿Continuar?')
    ) {
      this.store.reset();
    }
  }

  private fileName(): string {
    return exportName(this.store.cv(), this.store.result()?.offer.title ?? '');
  }
}
