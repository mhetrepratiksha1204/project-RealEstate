import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AppError, Booking } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { RentalService } from '../../core/services/rental.service';
import { applyServerErrors, readyToSubmit, toLocalInput } from '../../shared/helpers/forms';
import { PHONE } from '../../shared/validators';

@Component({ selector: 'ep-rental-form', templateUrl: './rental-form.component.html' })
export class RentalFormComponent implements OnInit {
  bookings: Booking[] = [];
  loading = true;
  saving = false;
  error = '';
  readonly form = this.fb.nonNullable.group({
    booking: ['', Validators.required],
    startDate: [toLocalInput(new Date()).slice(0, 10), Validators.required],
    termMonths: [11, [Validators.required, Validators.min(1), Validators.max(120)]],
    monthlyRent: [0, [Validators.required, Validators.min(1)]],
    terms: ['', Validators.maxLength(2000)],
    tenant: this.fb.nonNullable.group({
      occupants: [1, [Validators.required, Validators.min(1), Validators.max(30)]],
      occupation: ['', Validators.maxLength(80)],
      emergencyName: ['', Validators.maxLength(80)],
      emergencyPhone: ['', PHONE],
    }),
  });

  constructor(
    private fb: FormBuilder, private route: ActivatedRoute, private router: Router,
    public auth: AuthService, private rentals: RentalService, private toastr: ToastrService
  ) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.rentals.awaitingAgreement().subscribe({
      next: (bookings) => {
        this.bookings = bookings;
        const wanted = this.route.snapshot.queryParams['booking'];
        this.choose((bookings.find((b) => b.id === wanted) ?? bookings[0])?.id ?? '');
        this.loading = false;
      },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  choose(id: string): void {
    const booking = this.bookings.find((b) => b.id === id);
    if (booking) this.form.patchValue({ booking: id, monthlyRent: booking.offerAmount });
  }

  onBooking(event: Event): void { this.choose((event.target as HTMLSelectElement).value); }

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.rentals.create(this.form.getRawValue()).subscribe({
      next: (rental) => { this.toastr.success('Agreement created'); this.router.navigate([this.auth.home, 'rentals', rental.id]); },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }
}
