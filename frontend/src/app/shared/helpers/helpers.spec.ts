import { FormControl, FormGroup, Validators } from '@angular/forms';
import { toCsv } from './download';
import { applyServerErrors, readyToSubmit, toLocalInput } from './forms';

describe('helpers', () => {
  it('writes CSV that spreadsheets cannot run as formulas', () => {
    expect(toCsv([['Name', 'Total'], ['=HYPERLINK("x")', -5]])).toBe('\uFEFF"Name","Total"\r\n"\'=HYPERLINK(""x"")","-5"');
  });

  it('reveals errors when a form is not ready', () => {
    const form = new FormGroup({ name: new FormControl('', Validators.required) });
    expect(readyToSubmit(form)).toBeFalse();
    expect(form.controls.name.touched).toBeTrue();
  });

  it('puts API errors next to their fields, including nested ones', () => {
    const form = new FormGroup({ address: new FormGroup({ city: new FormControl('x') }) });
    applyServerErrors(form, { status: 400, message: '', errors: [{ field: 'address.city', message: 'Unknown city' }, { field: 'other', message: '' }] });
    expect(form.get('address.city')?.errors).toEqual({ server: 'Unknown city' });
  });

  it('formats dates for datetime inputs in local time', () => expect(toLocalInput(new Date(2026, 0, 5, 9, 30))).toBe('2026-01-05T09:30'));
});
