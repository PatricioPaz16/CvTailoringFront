import { ChangeDetectionStrategy, Component, input, linkedSignal, model } from '@angular/core';

/** Edita una lista como texto, separada por comas o por líneas. */
@Component({
  selector: 'app-list-field',
  template: `
    <label>
      <span class="label">{{ label() }}</span>
      <textarea
        class="field grow"
        rows="2"
        [value]="text()"
        (input)="onInput($any($event.target).value)"
      ></textarea>
    </label>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListFieldComponent {
  readonly label = input.required<string>();
  readonly items = model.required<string[]>();
  readonly separator = input<',' | '\n'>(',');

  /** Conserva lo que se está escribiendo ("React, ") mientras equivalga a la lista. */
  protected readonly text = linkedSignal<string[], string>({
    source: this.items,
    computation: (items, previous) =>
      previous && this.parse(previous.value).join('\0') === items.join('\0')
        ? previous.value
        : items.join(this.separator() === ',' ? ', ' : '\n'),
  });

  protected onInput(value: string): void {
    this.text.set(value);
    this.items.set(this.parse(value));
  }

  private parse(value: string): string[] {
    return value
      .split(this.separator())
      .map((item) => item.trim())
      .filter(Boolean);
  }
}
