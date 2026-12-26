import { Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'ep-stars',
  template: `
    <span class="stars" role="img" [attr.aria-label]="value + ' out of 5 stars'">
      <i *ngFor="let n of [1, 2, 3, 4, 5]" class="fa-star" [ngClass]="n <= rounded ? 'fa-solid' : 'fa-regular'" aria-hidden="true"></i>
    </span><span class="stars-text" *ngIf="count">{{ value }} ({{ count }})</span>
  `,
})
export class StarsComponent {
  @Input() value = 0;
  @Input() count = 0;
  get rounded(): number { return Math.round(this.value); }
}

let nextId = 0;

/** Star rating as a form control. Built on radio buttons, so arrow keys work. */
@Component({
  selector: 'ep-star-input',
  template: `
    <fieldset class="star-input" [disabled]="disabled" (focusout)="onTouched()">
      <legend>{{ label }}</legend>
      <label *ngFor="let n of [1, 2, 3, 4, 5]"><input type="radio" class="sr-only" [name]="name" [value]="n" [checked]="n === value" (change)="pick(n)"><i class="fa-star" [ngClass]="n <= value ? 'fa-solid' : 'fa-regular'" aria-hidden="true"></i><span class="sr-only">{{ n }} {{ n === 1 ? 'star' : 'stars' }}</span></label>
    </fieldset>
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => StarInputComponent), multi: true }],
})
export class StarInputComponent implements ControlValueAccessor {
  @Input() label = 'Rating';
  readonly name = `stars-${nextId++}`;
  value = 0;
  disabled = false;
  onTouched: () => void = () => undefined;
  private onChange: (value: number) => void = () => undefined;

  pick(value: number): void { this.value = value; this.onChange(value); }
  writeValue(value: number | null): void { this.value = value ?? 0; }
  registerOnChange(fn: (value: number) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; }
}
