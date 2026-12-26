import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { catchError, EMPTY, finalize, Observable, of, Subject, switchMap, takeUntil } from 'rxjs';
import { FOLLOW_UP_TYPES, LEAD_STAGES } from '../../core/constants';
import { AppError, FollowUp, FollowUpType, LeadDetail, LeadStage } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { DialogService } from '../../core/services/dialog.service';
import { UserService } from '../../core/services/user.service';
import { readyToSubmit, toLocalInput } from '../../shared/helpers/forms';
import { futureDate, notBlank } from '../../shared/validators';

@Component({ selector: 'ep-lead-detail', templateUrl: './lead-detail.component.html' })
export class LeadDetailComponent implements OnInit, OnDestroy {
  data?: LeadDetail;
  loading = true;
  busy = false;
  error = '';
  readonly types = FOLLOW_UP_TYPES;
  readonly minDate = toLocalInput(new Date());
  /** Conversion only happens through a confirmed booking. */
  readonly stages = LEAD_STAGES.filter((s) => s !== 'CONVERTED');
  readonly canManage = this.auth.can('leads:manage');
  readonly form = this.fb.nonNullable.group({
    type: ['CALL' as FollowUpType],
    notes: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(1000), notBlank]],
    dueAt: ['', futureDate],
  });
  private id = '';
  private readonly destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService, private fb: FormBuilder, private route: ActivatedRoute, private crm: CrmService,
    private users: UserService, private dialog: DialogService, private toastr: ToastrService
  ) {}

  get isClosed(): boolean { return ['LOST', 'CONVERTED'].includes(this.data?.lead.stage ?? ''); }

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
    this.crm.lead(this.id).subscribe({
      next: (data) => { this.data = data; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  changeStage(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const stage = select.value as LeadStage;
    const reason$: Observable<string | undefined> = stage === 'LOST' ? this.dialog.reason('Close this lead', 'Why was it lost?', 'Mark as lost') : of(undefined);
    // Show the saved stage until the change succeeds.
    select.value = this.data?.lead.stage ?? '';
    this.run(reason$.pipe(switchMap((reason) => this.crm.setStage(this.id, stage, reason))), 'Stage updated');
  }

  assign(): void {
    this.run(this.users.agentOptions().pipe(switchMap((a) => this.dialog.select('Assign an agent', a, 'Assign')), switchMap((agent) => this.crm.assign(this.id, agent))), 'Lead assigned');
  }

  addFollowUp(): void {
    if (!readyToSubmit(this.form)) return;
    const { type, notes, dueAt } = this.form.getRawValue();
    this.run(this.crm.addFollowUp({ lead: this.id, type, notes, ...(dueAt && { dueAt: new Date(dueAt).toISOString() }) }), dueAt ? 'Reminder set' : 'Added to the log', () => this.form.reset());
  }

  complete(item: FollowUp): void { this.run(this.crm.completeFollowUp(item.id), 'Marked as done'); }
  isOverdue(item: FollowUp): boolean { return !!item.dueAt && !item.completedAt && new Date(item.dueAt) < new Date(); }

  private run(action: Observable<unknown>, message: string, after?: () => void): void {
    this.busy = true;
    action.pipe(catchError(() => EMPTY), finalize(() => (this.busy = false))).subscribe(() => {
      after?.();
      this.toastr.success(message);
      this.load();
    });
  }
}
