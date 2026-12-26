import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Observable, of, switchMap } from 'rxjs';
import { LEAD_STAGES } from '../../core/constants';
import { AppError, Lead, LeadStage, PipelineColumn } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { DialogService } from '../../core/services/dialog.service';

@Component({ selector: 'ep-pipeline', templateUrl: './pipeline.component.html' })
export class PipelineComponent implements OnInit {
  columns: PipelineColumn[] = [];
  loading = true;
  error = '';
  dragged: Lead | null = null;
  over: LeadStage | null = null;
  readonly stages = LEAD_STAGES.filter((s) => s !== 'CONVERTED');

  constructor(public auth: AuthService, private crm: CrmService, private dialog: DialogService, private toastr: ToastrService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.error = '';
    this.crm.pipeline().subscribe({
      next: (columns) => { this.columns = columns; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  dragOver(event: DragEvent, stage: LeadStage): void {
    if (!this.dragged || this.dragged.stage === stage || stage === 'CONVERTED') return;
    event.preventDefault();
    this.over = stage;
  }

  drop(event: DragEvent, stage: LeadStage): void {
    event.preventDefault();
    if (this.dragged) this.move(this.dragged, stage);
    this.dragged = this.over = null;
  }

  /** Keyboard and touch alternative to dragging. */
  pick(lead: Lead, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const stage = select.value as LeadStage;
    select.value = lead.stage;
    this.move(lead, stage);
  }

  private move(lead: Lead, stage: LeadStage): void {
    if (lead.stage === stage) return;
    const reason$: Observable<string | undefined> = stage === 'LOST' ? this.dialog.reason('Close this lead', 'Why was it lost?', 'Mark as lost') : of(undefined);
    reason$.pipe(switchMap((reason) => this.crm.setStage(lead.id, stage, reason))).subscribe({
      next: () => { this.toastr.success(`${lead.buyer.name} moved`); this.load(); },
      error: () => undefined,
    });
  }
}
