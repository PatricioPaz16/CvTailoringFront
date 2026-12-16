import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Subir, bajar y eliminar un elemento de una lista. */
@Component({
  selector: 'app-item-actions',
  template: `
    <button
      type="button"
      class="icon-btn"
      [attr.aria-label]="'Subir ' + label()"
      [disabled]="index() === 0"
      (click)="move.emit(-1)"
    >
      <span class="material-icons" aria-hidden="true">arrow_upward</span>
    </button>
    <button
      type="button"
      class="icon-btn"
      [attr.aria-label]="'Bajar ' + label()"
      [disabled]="index() === count() - 1"
      (click)="move.emit(1)"
    >
      <span class="material-icons" aria-hidden="true">arrow_downward</span>
    </button>
    <button
      type="button"
      class="icon-btn"
      [attr.aria-label]="'Eliminar ' + label()"
      (click)="remove.emit()"
    >
      <span class="material-icons" aria-hidden="true">close</span>
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemActionsComponent {
  readonly index = input.required<number>();
  readonly count = input.required<number>();
  readonly label = input.required<string>();
  readonly move = output<-1 | 1>();
  readonly remove = output<void>();
}
