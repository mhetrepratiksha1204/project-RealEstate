import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Commission, Invoice, Page, Payment, Query } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class FinanceService {
  constructor(private api: ApiService) {}

  invoices(query: Query): Observable<Page<Invoice>> { return this.api.page('invoices', query); }
  invoice(id: string): Observable<{ invoice: Invoice; payments: Payment[] }> { return this.api.get(`invoices/${id}`); }
  payments(query: Query): Observable<Page<Payment>> { return this.api.page('payments', query); }
  recordPayment(data: { invoice: string; method: string; transactionRef: string; paidOn: string }): Observable<Payment> { return this.api.post('payments', data); }
  reviewPayment(id: string, decision: 'VERIFIED' | 'REJECTED', reason?: string): Observable<Payment> { return this.api.patch(`payments/${id}/review`, { decision, reason }); }
  commissions(query: Query): Observable<Page<Commission>> { return this.api.page('commissions', query); }
  payCommission(id: string): Observable<Commission> { return this.api.patch(`commissions/${id}/pay`); }
}
