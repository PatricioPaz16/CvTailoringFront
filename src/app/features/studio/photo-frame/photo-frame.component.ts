import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { CvPhoto } from '../models/cv.models';

/** Mismo encuadre en el recortador y en el documento. */
@Component({
  selector: 'app-photo-frame',
  template: `<img
    [src]="photo().src"
    [alt]="alt()"
    draggable="false"
    [style.object-position]="photo().x + '% ' + photo().y + '%'"
    [style.transform-origin]="photo().x + '% ' + photo().y + '%'"
    [style.transform]="'scale(' + photo().zoom + ')'"
  />`,
  styles: `
    :host {
      display: block;
      aspect-ratio: 4 / 5;
      overflow: hidden;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhotoFrameComponent {
  readonly photo = input.required<CvPhoto>();
  readonly alt = input('');
}
