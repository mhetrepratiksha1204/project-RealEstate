import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Observable, switchMap } from 'rxjs';
import { Payment } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { FinanceService } from '../../core/services/finance.service';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({ selector: 'ep-payment-list', templateUrl: './payment-list.component.html' })
export class PaymentListComponent extends PagedList<Payment> {
  readonly isBuyer = this.auth.role === 'BUYER';
  readonly canVerify = this.auth.can('payments:verify');

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private finance: FinanceService, private dialog: DialogService, private toastr: ToastrService) { super(route, router); }

  protected fetch(filters: Params) { return this.finance.payments(filters); }
  verify(p: Payment): void {
    this.run(this.dialog.confirm('Verify this payment?', `Confirm that ₹${p.amount.toLocaleString('en-IN')} from ${p.buyer.name} has been received.`, 'Verify').pipe(switchMap(() => this.finance.reviewPayment(p.id, 'VERIFIED'))), 'Payment verified');
  }
  reject(p: Payment): void {
    this.run(this.dialog.reason('Reject this payment', 'The payer sees this reason and can try again.', 'Reject').pipe(switchMap((r) => this.finance.reviewPayment(p.id, 'REJECTED', r))), 'Payment rejected');
  }
  private run(action: Observable<unknown>, message: string): void {
    action.subscribe({ next: () => { this.toastr.success(message); this.reload(); }, error: () => undefined });
  }
}
