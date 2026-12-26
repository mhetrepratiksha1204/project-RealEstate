import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Subject, switchMap, takeUntil } from 'rxjs';
import { AppError, RentalDetail } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { RentalService } from '../../core/services/rental.service';
import { readyToSubmit } from '../../shared/helpers/forms';

@Component({ selector: 'ep-rental-detail', templateUrl: './rental-detail.component.html' })
export class RentalDetailComponent implements OnInit, OnDestroy {
  data?: RentalDetail;
  loading = true;
  saving = false;
  renewing = false;
  error = '';
  readonly canManage = this.auth.can('rentals:manage');
  readonly form = this.fb.nonNullable.group({
    months: [11, [Validators.required, Validators.min(1), Validators.max(60)]],
    monthlyRent: [0, [Validators.required, Validators.min(1)]],
  });
  private id = '';
  private readonly destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService, private fb: FormBuilder, private route: ActivatedRoute,
    private rentals: RentalService, private dialog: DialogService, private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.id = params.get('id') ?? '';
      this.loading = true;
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.error = '';
    this.rentals.get(this.id).subscribe({
      next: (data) => { this.data = data; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  openRenew(): void {
    this.form.reset({ months: 11, monthlyRent: this.data?.rental.monthlyRent });
    this.renewing = true;
  }

  renew(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.rentals.renew(this.id, this.form.getRawValue()).subscribe({
      next: () => { this.saving = this.renewing = false; this.toastr.success('Agreement renewed'); this.load(); },
      error: () => (this.saving = false),
    });
  }

  end(): void {
    this.dialog.reason('End this agreement', 'The property goes back on the market. Rent already due stays payable; later invoices are voided.', 'End agreement')
      .pipe(switchMap((reason) => this.rentals.end(this.id, reason)))
      .subscribe({ next: () => { this.toastr.success('Agreement ended'); this.load(); }, error: () => undefined });
  }
}
