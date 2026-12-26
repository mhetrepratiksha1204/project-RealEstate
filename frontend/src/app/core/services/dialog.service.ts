import { Injectable } from '@angular/core';
import { filter, from, map, Observable } from 'rxjs';
import Swal, { SweetAlertOptions } from 'sweetalert2';

const theme = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  showCancelButton: true,
  customClass: { popup: 'ep-dialog', confirmButton: 'btn btn-primary', cancelButton: 'btn btn-light', input: 'form-control' },
});

/** Each dialog emits once when confirmed, and completes silently when dismissed. */
@Injectable({ providedIn: 'root' })
export class DialogService {
  confirm(title: string, text: string, confirmButtonText: string, danger = false): Observable<true> {
    return this.open<true>({
      title, text, confirmButtonText,
      ...(danger && { customClass: { popup: 'ep-dialog', confirmButton: 'btn btn-danger', cancelButton: 'btn btn-light' } }),
    });
  }

  reason(title: string, text: string, confirmButtonText: string): Observable<string> {
    return this.open<string>({
      title, text, confirmButtonText, input: 'textarea', inputAttributes: { maxlength: '300', 'aria-label': 'Reason' },
      inputValidator: (value) => (value.trim().length < 5 ? 'Write at least 5 characters' : null),
    });
  }

  amount(title: string, text: string, inputLabel: string, inputValue: number, confirmButtonText: string): Observable<number> {
    return this.open<string>({
      title, text, inputLabel, inputValue, confirmButtonText, input: 'number', inputAttributes: { min: '1', step: '1' },
      inputValidator: (value) => (Number(value) >= 1 ? null : 'Enter an amount'),
    }).pipe(map(Number));
  }

  select(title: string, inputOptions: Record<string, string>, confirmButtonText: string): Observable<string> {
    return this.open<string>({
      title, confirmButtonText, input: 'select', inputOptions, inputPlaceholder: 'Choose one',
      inputValidator: (value) => (value ? null : 'Choose an option'),
    });
  }

  private open<T>(options: SweetAlertOptions): Observable<T> {
    return from(theme.fire(options)).pipe(filter((r) => r.isConfirmed), map((r) => r.value as T));
  }
}
