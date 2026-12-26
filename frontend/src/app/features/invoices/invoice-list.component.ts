import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { Invoice } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { FinanceService } from '../../core/services/finance.service';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({ selector: 'ep-invoice-list', templateUrl: './invoice-list.component.html' })
export class InvoiceListComponent extends PagedList<Invoice> {
  readonly isBuyer = this.auth.role === 'BUYER';

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private finance: FinanceService) { super(route, router); }

  protected fetch(filters: Params) { return this.finance.invoices(filters); }
}
