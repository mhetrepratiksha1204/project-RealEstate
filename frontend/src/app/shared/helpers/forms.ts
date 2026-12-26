import { FormGroup } from '@angular/forms';
import { AppError } from '../../core/models';

/** Reveals validation messages. Returns true when the form can be sent. */
export function readyToSubmit(form: FormGroup): boolean {
  form.markAllAsTouched();
  if (form.invalid) setTimeout(() => document.querySelector<HTMLElement>('form .is-invalid')?.focus());
  return form.valid;
}

/** Puts field errors from the API next to the matching inputs. */
export function applyServerErrors(form: FormGroup, error: AppError): void {
  error.errors?.forEach(({ field, message }) => {
    const control = form.get(field.replace(/\[(\d+)\]/g, '.$1'));
    control?.setErrors({ server: message });
    control?.markAsTouched();
  });
}

/** Value for a `datetime-local` input, in the user's own time zone. */
export function toLocalInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
