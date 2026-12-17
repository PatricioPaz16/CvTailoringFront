import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { NotificationService } from '../../../core/services/notification.service';
import { ACCENTS, DENSITIES, TEMPLATES } from '../models/design.options';
import { PhotoFrameComponent } from '../photo-frame/photo-frame.component';
import { StudioStore } from '../services/studio.store';
import { PhotoError, formalizePhoto } from '../utils/formal-photo';
import { readPhoto } from '../utils/photo';

const clamp = (value: number) => Math.min(100, Math.max(0, value));

@Component({
  selector: 'app-design-panel',
  imports: [PhotoFrameComponent],
  templateUrl: './design-panel.component.html',
  styleUrl: './design-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DesignPanelComponent {
  protected readonly store = inject(StudioStore);
  private readonly notification = inject(NotificationService);

  protected readonly templates = TEMPLATES;
  protected readonly accents = ACCENTS;
  protected readonly densities = DENSITIES;
  protected readonly sliders = [
    { key: 'zoom', label: 'Zoom', min: 1, max: 3, step: 0.05 },
    { key: 'x', label: 'Horizontal', min: 0, max: 100, step: 1 },
    { key: 'y', label: 'Vertical', min: 0, max: 100, step: 1 },
  ] as const;
  protected readonly dragging = signal(false);
  protected readonly formalizing = signal(false);

  protected async onPhoto(event: Event): Promise<void> {
    const element = event.target as HTMLInputElement;
    const file = element.files?.[0];
    element.value = '';
    if (!file) return;
    try {
      this.store.photo.set({ src: await readPhoto(file), visible: true, zoom: 1, x: 50, y: 50 });
    } catch {
      this.notification.error('No se pudo leer la imagen. Usa un archivo JPG, PNG o WebP.');
    }
  }

  protected async formalize(): Promise<void> {
    const photo = this.store.photo();
    if (!photo) return;
    this.formalizing.set(true);
    try {
      const src = await formalizePhoto(photo.src, this.store.result()?.offer.sector);
      // Pudo cambiar o quitar la foto mientras se procesaba.
      if (this.store.photo()?.src !== photo.src) return;
      this.store.patchPhoto({ src, original: photo.src, zoom: 1, x: 50, y: 50 });
    } catch (error) {
      this.notification.error(
        error instanceof PhotoError
          ? error.message
          : 'No se pudo procesar la foto. Revisa tu conexión e inténtalo de nuevo.',
      );
    } finally {
      this.formalizing.set(false);
    }
  }

  protected restorePhoto(original: string): void {
    this.store.patchPhoto({ src: original, original: undefined, zoom: 1, x: 50, y: 50 });
  }

  protected setFraming(key: 'zoom' | 'x' | 'y', value: number): void {
    this.store.patchPhoto({ [key]: value });
  }

  protected startDrag(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragging.set(true);
  }

  protected drag(event: PointerEvent): void {
    const photo = this.store.photo();
    if (!this.dragging() || !photo) return;
    const { width, height } = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.store.patchPhoto({
      x: clamp(photo.x - (event.movementX / width) * 100),
      y: clamp(photo.y - (event.movementY / height) * 100),
    });
  }
}
