import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Observable, Subject, switchMap, takeUntil } from 'rxjs';
import { PAYMENT_METHODS } from '../../core/constants';
import { AppError, Invoice, Payment } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { FinanceService } from '../../core/services/finance.service';
import { applyServerErrors, readyToSubmit, toLocalInput } from '../../shared/helpers/forms';

@Component({ selector: 'ep-invoice-detail', templateUrl: './invoice-detail.component.html' })
export class InvoiceDetailComponent implements OnInit, OnDestroy {
  invoice?: Invoice;
  payments: Payment[] = [];
  loading = true;
  saving = false;
  paying = false;
  error = '';
  readonly methods = PAYMENT_METHODS;
  readonly today = toLocalInput(new Date()).slice(0, 10);
  readonly isBuyer = this.auth.role === 'BUYER';
  readonly form = this.fb.nonNullable.group({
    method: ['UPI'],
    transactionRef: ['', Validators.maxLength(60)],
    paidOn: [this.today, Validators.required],
  });
  private id = '';
  private readonly destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService, private fb: FormBuilder, private route: ActivatedRoute,
    private finance: FinanceService, private dialog: DialogService, private toastr: ToastrService
  ) {}

  get pending(): Payment | undefined { return this.payments.find((p) => p.status === 'PENDING'); }
  get canPay(): boolean { return this.invoice?.status === 'DUE' && !this.pending && this.auth.can('payments:record'); }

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
    this.finance.invoice(this.id).subscribe({
      next: ({ invoice, payments }) => { this.invoice = invoice; this.payments = payments; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  recordedBy(payment: Payment): string { return typeof payment.recordedBy === 'string' ? '' : payment.recordedBy.name; }
  print(): void { window.print(); }

  pay(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.finance.recordPayment({ invoice: this.id, ...this.form.getRawValue() }).subscribe({
      next: () => {
        this.saving = this.paying = false;
        this.toastr.success(this.isBuyer ? 'Payment recorded. The owner will verify it' : 'Payment recorded');
        this.load();
      },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }

  verify(payment: Payment): void {
    this.run(this.dialog.confirm('Verify this payment?', `Confirm that ₹${payment.amount.toLocaleString('en-IN')} has reached you.`, 'Verify').pipe(switchMap(() => this.finance.reviewPayment(payment.id, 'VERIFIED'))), 'Payment verified');
  }
  reject(payment: Payment): void {
    this.run(this.dialog.reason('Reject this payment', 'The payer sees this reason and can try again.', 'Reject').pipe(switchMap((r) => this.finance.reviewPayment(payment.id, 'REJECTED', r))), 'Payment rejected');
  }

  private run(action: Observable<unknown>, message: string): void {
    action.subscribe({ next: () => { this.toastr.success(message); this.load(); }, error: () => undefined });
  }
}
