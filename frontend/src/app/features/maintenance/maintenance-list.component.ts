import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { switchMap, takeUntil } from 'rxjs';
import { MAINTENANCE_CATEGORIES } from '../../core/constants';
import { AppError, MaintenanceRequest, Rental } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { RentalService } from '../../core/services/rental.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { PagedList } from '../../shared/helpers/paged-list';
import { notBlank } from '../../shared/validators';

@Component({ selector: 'ep-maintenance-list', templateUrl: './maintenance-list.component.html' })
export class MaintenanceListComponent extends PagedList<MaintenanceRequest> implements OnInit {
  readonly categories = MAINTENANCE_CATEGORIES;
  readonly canRequest = this.auth.can('maintenance:request');
  readonly canManage = this.auth.can('maintenance:manage');
  homes: Rental[] = [];
  creating = false;
  saving = false;
  selected: MaintenanceRequest | null = null;
  note = this.fb.nonNullable.control('', Validators.maxLength(500));
  readonly form = this.fb.nonNullable.group({
    rental: ['', Validators.required],
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(100), notBlank]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000), notBlank]],
    category: ['PLUMBING'],
    priority: ['MEDIUM'],
  });

  constructor(
    route: ActivatedRoute, router: Router, public auth: AuthService, private fb: FormBuilder,
    private rentals: RentalService, private dialog: DialogService, private toastr: ToastrService
  ) { super(route, router); }

  protected fetch(filters: Params) { return this.rentals.maintenance(filters); }

  override ngOnInit(): void {
    super.ngOnInit();
    if (!this.canRequest) return;
    this.rentals.list({ status: 'ACTIVE', limit: 50 }).pipe(takeUntil(this.destroy$)).subscribe({
      next: ({ items }) => {
        this.homes = items;
        const wanted = this.route.snapshot.queryParams['new'];
        if (items.some((r) => r.id === wanted)) this.open(wanted);
      },
      error: () => undefined,
    });
  }

  open(rental = this.homes[0]?.id): void {
    this.form.reset({ rental });
    this.creating = true;
  }

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.rentals.requestMaintenance(this.form.getRawValue()).subscribe({
      next: () => { this.saving = this.creating = false; this.toastr.success('Request sent'); this.reload(); },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }

  view(item: MaintenanceRequest): void { this.note.reset(); this.selected = item; }
  isOpen(item: MaintenanceRequest): boolean { return item.status === 'OPEN' || item.status === 'IN_PROGRESS'; }

  update(status: 'IN_PROGRESS' | 'RESOLVED'): void {
    if (!this.selected || this.note.invalid) return;
    this.saving = true;
    this.rentals.updateMaintenance(this.selected.id, status, this.note.value).subscribe({
      next: () => { this.saving = false; this.selected = null; this.toastr.success('Request updated'); this.reload(); },
      error: () => (this.saving = false),
    });
  }

  cancel(item: MaintenanceRequest): void {
    this.dialog.confirm('Cancel this request?', item.title, 'Cancel request', true).pipe(switchMap(() => this.rentals.updateMaintenance(item.id, 'CANCELLED')))
      .subscribe({ next: () => { this.selected = null; this.toastr.success('Request cancelled'); this.reload(); }, error: () => undefined });
  }
}
