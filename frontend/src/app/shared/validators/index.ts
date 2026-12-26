import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

export const PHONE = Validators.pattern(/^\+?[0-9 ]{10,15}$/);

export const strongPassword: ValidatorFn = ({ value }) =>
  !value || /(?=.*[A-Za-z])(?=.*\d).{8,}/.test(value) ? null : { weakPassword: true };

export const futureDate: ValidatorFn = ({ value }) => (!value || new Date(value) > new Date() ? null : { pastDate: true });

export const notBlank: ValidatorFn = ({ value }) => (typeof value === 'string' && value && !value.trim() ? { required: true } : null);

/** Cross-field: both controls must hold the same value. */
export function matches(first: string, second: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(first)?.value;
    const control = group.get(second);
    if (!control?.value || a === control.value) return null;
    return { mismatch: true };
  };
}

/** Cross-field: the lower bound may not exceed the upper bound. */
export function validRange(min: string, max: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const low = Number(group.get(min)?.value);
    const high = Number(group.get(max)?.value);
    return low && high && low > high ? { range: true } : null;
  };
}
