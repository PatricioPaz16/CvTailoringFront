import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { NotificationService } from '../../../core/services/notification.service';
import { ACCENTS, DENSITIES, PHOTO_STYLES, PhotoStyle, TEMPLATES } from '../models/design.options';
import { PhotoFrameComponent } from '../photo-frame/photo-frame.component';
import { StudioStore } from '../services/studio.store';
import { TailoringApiService, apiErrorMessage } from '../services/tailoring-api.service';
import { PhotoError, formalizePhoto, photoReferences } from '../utils/formal-photo';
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
  private readonly api = inject(TailoringApiService);

  protected readonly templates = TEMPLATES;
  protected readonly accents = ACCENTS;
  protected readonly densities = DENSITIES;
  protected readonly photoStyles = PHOTO_STYLES;
  protected readonly sliders = [
    { key: 'zoom', label: 'Zoom', min: 1, max: 3, step: 0.05 },
    { key: 'x', label: 'Horizontal', min: 0, max: 100, step: 1 },
    { key: 'y', label: 'Vertical', min: 0, max: 100, step: 1 },
  ] as const;
  protected readonly dragging = signal(false);
  protected readonly styling = signal(false);
  protected readonly photoStyle = signal<PhotoStyle>('formal');
  protected readonly photoRequest = signal('');
  protected readonly canStyle = computed(
    () =>
      !this.styling() && (this.photoStyle() !== 'custom' || this.photoRequest().trim().length > 3),
  );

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

  protected async stylePhoto(): Promise<void> {
    const photo = this.store.photo();
    if (!photo) return;
    // Siempre desde la original: encadenar ediciones iría alejando el parecido.
    const original = photo.original ?? photo.src;
    this.styling.set(true);
    try {
      const src = await this.styled(original);
      // Pudo cambiar o quitar la foto mientras se procesaba.
      if (this.store.photo()?.src !== photo.src) return;
      this.store.patchPhoto({ src, original, zoom: 1, x: 50, y: 50 });
    } catch (error) {
      this.notification.error(
        error instanceof PhotoError
          ? error.message
          : error instanceof HttpErrorResponse
            ? apiErrorMessage(error)
            : 'No se pudo procesar la foto. Revisa tu conexión e inténtalo de nuevo.',
      );
    } finally {
      this.styling.set(false);
    }
  }

  private async styled(original: string): Promise<string> {
    const style = this.photoStyle();
    if (style === 'backdrop') {
      return formalizePhoto(original, this.store.result()?.offer.sector);
    }
    const { image } = await firstValueFrom(
      this.api.restylePhoto(
        await photoReferences(original),
        style,
        this.photoRequest().trim(),
        this.store.input().apiKey.trim(),
      ),
    );
    return image;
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
