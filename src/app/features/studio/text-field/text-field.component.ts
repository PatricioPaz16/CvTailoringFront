import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-text-field',
  template: `
    <label>
      <span class="label">{{ label() }}</span>
      @if (multiline()) {
        <textarea
          class="field grow"
          rows="2"
          [value]="value()"
          (input)="value.set($any($event.target).value)"
        ></textarea>
      } @else {
        <input
          class="field"
          [type]="type()"
          [placeholder]="placeholder()"
          [value]="value()"
          (input)="value.set($any($event.target).value)"
        />
      }
    </label>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextFieldComponent {
  readonly label = input.required<string>();
  readonly value = model.required<string>();
  readonly multiline = input(false);
  readonly type = input<'text' | 'email' | 'tel' | 'url'>('text');
  readonly placeholder = input('');
}
