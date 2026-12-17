import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SourceInput, StudioStore } from '../services/studio.store';

@Component({
  selector: 'app-source-panel',
  templateUrl: './source-panel.component.html',
  styleUrl: './source-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SourcePanelComponent {
  protected readonly store = inject(StudioStore);
  protected readonly accept = '.pdf,.docx,.tex,.txt,.json';
  protected readonly languages: { value: SourceInput['language']; label: string }[] = [
    { value: 'auto', label: 'El de la oferta' },
    { value: 'es', label: 'Español' },
    { value: 'en', label: 'Inglés' },
  ];

  protected onFile(target: 'offer' | 'cv', event: Event): void {
    const element = event.target as HTMLInputElement;
    const file = element.files?.[0];
    // Permite volver a elegir el mismo archivo.
    element.value = '';
    if (file) this.store.importFile(target, file);
  }

  protected onDrop(target: 'offer' | 'cv', event: DragEvent): void {
    const file = event.dataTransfer?.files[0];
    if (!file) return;
    event.preventDefault();
    if (!this.store.busy()) this.store.importFile(target, file);
  }

  protected tailor(): void {
    const replace =
      !this.store.edited() ||
      confirm('La nueva adaptación reemplazará los cambios que hiciste en el CV. ¿Continuar?');
    if (replace) this.store.tailor();
  }
}
