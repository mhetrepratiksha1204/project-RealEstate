import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { switchMap } from 'rxjs';
import { LEAD_STAGES } from '../../core/constants';
import { Lead } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { DialogService } from '../../core/services/dialog.service';
import { UserService } from '../../core/services/user.service';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({ selector: 'ep-lead-list', templateUrl: './lead-list.component.html' })
export class LeadListComponent extends PagedList<Lead> {
  readonly title: string = this.route.snapshot.data['title'];
  readonly stages = LEAD_STAGES;
  readonly isBuyer = this.auth.role === 'BUYER';

  constructor(
    route: ActivatedRoute, router: Router, public auth: AuthService, private crm: CrmService,
    private users: UserService, private dialog: DialogService, private toastr: ToastrService
  ) { super(route, router); }

  protected fetch(filters: Params) { return this.crm.leads(filters); }

  assign(lead: Lead): void {
    this.users.agentOptions().pipe(
      switchMap((agents) => this.dialog.select('Assign an agent', agents, 'Assign')),
      switchMap((agent) => this.crm.assign(lead.id, agent))
    ).subscribe({ next: () => { this.toastr.success('Lead assigned'); this.reload(); }, error: () => undefined });
  }
}
