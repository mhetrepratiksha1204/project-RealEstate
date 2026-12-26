import { FormControl, FormGroup } from '@angular/forms';
import { futureDate, matches, notBlank, PHONE, strongPassword, validRange } from '.';

describe('validators', () => {
  const errors = (validator: typeof notBlank, value: unknown) => validator(new FormControl(value));

  it('needs letters, numbers and eight characters in a password', () => {
    expect(errors(strongPassword, 'short1')).toEqual({ weakPassword: true });
    expect(errors(strongPassword, 'onlyletters')).toEqual({ weakPassword: true });
    expect(errors(strongPassword, 'letters123')).toBeNull();
  });

  it('accepts Indian and international phone numbers', () => {
    expect(errors(PHONE, '+91 98765 43210')).toBeNull();
    expect(errors(PHONE, '12345')).not.toBeNull();
  });

  it('rejects past dates and blank text', () => {
    expect(errors(futureDate, '2020-01-01T10:00')).toEqual({ pastDate: true });
    expect(errors(futureDate, new Date(Date.now() + 1e6).toISOString())).toBeNull();
    expect(errors(notBlank, '   ')).toEqual({ required: true });
  });

  it('compares two fields', () => {
    const pair = (a: unknown, b: unknown) => new FormGroup({ a: new FormControl(a), b: new FormControl(b) });
    expect(matches('a', 'b')(pair('x', 'y'))).toEqual({ mismatch: true });
    expect(matches('a', 'b')(pair('x', 'x'))).toBeNull();
    expect(validRange('a', 'b')(pair(500, 100))).toEqual({ range: true });
    expect(validRange('a', 'b')(pair(500, null))).toBeNull();
  });
});
