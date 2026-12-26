import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Observable, switchMap } from 'rxjs';
import { SiteVisit, VisitStatus } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { DialogService } from '../../core/services/dialog.service';
import { readyToSubmit, toLocalInput } from '../../shared/helpers/forms';
import { PagedList } from '../../shared/helpers/paged-list';
import { futureDate } from '../../shared/validators';

@Component({ selector: 'ep-visit-list', templateUrl: './visit-list.component.html' })
export class VisitListComponent extends PagedList<SiteVisit> {
  readonly statuses: VisitStatus[] = ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED'];
  readonly canManage = this.auth.can('visits:manage');
  readonly canCancel = this.canManage || this.auth.can('visits:request');
  readonly minDate = toLocalInput(new Date());
  readonly form = this.fb.nonNullable.group({ scheduledAt: ['', [Validators.required, futureDate]] });
  rescheduling: SiteVisit | null = null;

  constructor(
    route: ActivatedRoute, router: Router, public auth: AuthService, private fb: FormBuilder,
    private crm: CrmService, private dialog: DialogService, private toastr: ToastrService
  ) { super(route, router); }

  protected fetch(filters: Params) { return this.crm.visits(filters); }
  isOpen(v: SiteVisit): boolean { return ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'].includes(v.status); }
  isPast(v: SiteVisit): boolean { return new Date(v.scheduledAt) < new Date(); }

  confirm(v: SiteVisit): void { this.run(this.crm.setVisitStatus(v.id, 'CONFIRMED'), 'Visit confirmed'); }
  complete(v: SiteVisit): void { this.run(this.crm.setVisitStatus(v.id, 'COMPLETED'), 'Visit completed'); }
  cancel(v: SiteVisit): void {
    this.run(this.dialog.confirm('Cancel this visit?', v.property.title, 'Cancel visit', true).pipe(switchMap(() => this.crm.setVisitStatus(v.id, 'CANCELLED'))), 'Visit cancelled');
  }
  openReschedule(v: SiteVisit): void {
    this.form.reset({ scheduledAt: this.isPast(v) ? '' : toLocalInput(new Date(v.scheduledAt)) });
    this.rescheduling = v;
  }
  reschedule(): void {
    if (!this.rescheduling || !readyToSubmit(this.form)) return;
    const scheduledAt = new Date(this.form.getRawValue().scheduledAt).toISOString();
    this.run(this.crm.setVisitStatus(this.rescheduling.id, 'RESCHEDULED', { scheduledAt }), 'Visit rescheduled');
  }

  private run(action: Observable<unknown>, message: string): void {
    action.subscribe({ next: () => { this.rescheduling = null; this.toastr.success(message); this.reload(); }, error: () => undefined });
  }
}
