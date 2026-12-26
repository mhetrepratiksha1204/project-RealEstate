import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { switchMap } from 'rxjs';
import { Commission } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { FinanceService } from '../../core/services/finance.service';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({ selector: 'ep-commission-list', templateUrl: './commission-list.component.html' })
export class CommissionListComponent extends PagedList<Commission> {
  readonly canPay = this.auth.can('commissions:manage');

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private finance: FinanceService, private dialog: DialogService, private toastr: ToastrService) { super(route, router); }

  protected fetch(filters: Params) { return this.finance.commissions(filters); }
  pay(c: Commission): void {
    this.dialog.confirm('Mark as paid?', `₹${c.amount.toLocaleString('en-IN')} to ${c.agent?.name}. This can't be undone.`, 'Mark as paid').pipe(switchMap(() => this.finance.payCommission(c.id)))
      .subscribe({ next: () => { this.toastr.success('Commission marked as paid'); this.reload(); }, error: () => undefined });
  }
}
