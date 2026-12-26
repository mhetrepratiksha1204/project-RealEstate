import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { FollowUp, Lead } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({ selector: 'ep-follow-up-list', templateUrl: './follow-up-list.component.html' })
export class FollowUpListComponent extends PagedList<FollowUp<Lead>> {
  readonly views = [{ key: '', label: 'All open' }, { key: 'overdue', label: 'Overdue' }, { key: 'upcoming', label: 'Upcoming' }, { key: 'done', label: 'Done' }];

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private crm: CrmService, private toastr: ToastrService) { super(route, router); }

  protected fetch(filters: Params) { return this.crm.followUps(filters); }
  isOverdue(item: FollowUp<Lead>): boolean { return !item.completedAt && !!item.dueAt && new Date(item.dueAt) < new Date(); }
  complete(item: FollowUp<Lead>): void {
    this.crm.completeFollowUp(item.id).subscribe({ next: () => { this.toastr.success('Marked as done'); this.reload(); }, error: () => undefined });
  }
}
