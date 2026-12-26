import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AppError, Tenant } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { RentalService } from '../../core/services/rental.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { PagedList } from '../../shared/helpers/paged-list';
import { PHONE } from '../../shared/validators';

@Component({ selector: 'ep-tenant-list', templateUrl: './tenant-list.component.html' })
export class TenantListComponent extends PagedList<Tenant> {
  editing: Tenant | null = null;
  saving = false;
  readonly form = this.fb.nonNullable.group({
    occupants: [1, [Validators.required, Validators.min(1), Validators.max(30)]],
    occupation: ['', Validators.maxLength(80)],
    emergencyName: ['', Validators.maxLength(80)],
    emergencyPhone: ['', PHONE],
  });

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private fb: FormBuilder, private rentals: RentalService, private toastr: ToastrService) { super(route, router); }

  protected fetch(filters: Params) { return this.rentals.tenants(filters); }
  edit(tenant: Tenant): void { this.form.reset(tenant); this.editing = tenant; }

  submit(): void {
    if (!this.editing || !readyToSubmit(this.form)) return;
    this.saving = true;
    this.rentals.updateTenant(this.editing.id, this.form.getRawValue()).subscribe({
      next: () => { this.saving = false; this.editing = null; this.toastr.success('Tenant updated'); this.reload(); },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }
}
