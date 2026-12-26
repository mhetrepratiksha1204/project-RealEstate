import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

@Component({
  selector: 'ep-field-error',
  template: `<small class="field-error" role="alert" *ngIf="control?.touched && message">{{ message }}</small>`,
})
export class FieldErrorComponent {
  @Input() control: AbstractControl | null = null;
  @Input() label = 'This field';

  get message(): string {
    const e = this.control?.errors;
    if (!e) return '';
    if (e['server']) return e['server'];
    if (e['required']) return `${this.label} is required`;
    if (e['email']) return 'Enter a valid email address';
    if (e['minlength']) return `${this.label} needs at least ${e['minlength'].requiredLength} characters`;
    if (e['maxlength']) return `${this.label} can be up to ${e['maxlength'].requiredLength} characters`;
    if (e['min']) return `${this.label} must be at least ${e['min'].min}`;
    if (e['max']) return `${this.label} can be at most ${e['max'].max}`;
    if (e['weakPassword']) return 'Use at least 8 characters with a letter and a number';
    if (e['pastDate']) return 'Choose a time in the future';
    return `${this.label} is not valid`;
  }
}
