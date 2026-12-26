import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Observable } from 'rxjs';
import { AppError, Property } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { applyServerErrors, readyToSubmit, toLocalInput } from '../../shared/helpers/forms';
import { futureDate, notBlank, PHONE } from '../../shared/validators';

export type RequestKind = 'enquiry' | 'visit' | 'booking';
const COPY: Record<RequestKind, { title: string; action: string; done: string }> = {
  enquiry: { title: 'Ask a question', action: 'Send enquiry', done: 'Enquiry sent. The agent will contact you' },
  visit: { title: 'Schedule a visit', action: 'Request visit', done: 'Visit requested. The agent will confirm the time' },
  booking: { title: 'Request booking', action: 'Send request', done: 'Booking requested. The owner will review it' },
};

/** The buyer's three requests share one dialog; only the fields for `kind` are enabled. */
@Component({ selector: 'ep-request-form', templateUrl: './request-form.component.html' })
export class RequestFormComponent implements OnInit {
  @Input() kind: RequestKind = 'enquiry';
  @Input() property!: Property;
  @Output() sent = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  saving = false;
  readonly minDate = toLocalInput(new Date());
  readonly form = this.fb.nonNullable.group({
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000), notBlank]],
    phone: [this.auth.user?.phone ?? '', PHONE],
    scheduledAt: ['', [Validators.required, futureDate]],
    offerAmount: [0, [Validators.required, Validators.min(1)]],
    moveInDate: ['', futureDate],
    note: ['', Validators.maxLength(500)],
  });

  constructor(private fb: FormBuilder, private auth: AuthService, private crm: CrmService, private toastr: ToastrService) {}

  get copy() { return COPY[this.kind]; }

  ngOnInit(): void {
    const c = this.form.controls;
    c.offerAmount.setValue(this.property.price);
    const used = { enquiry: [c.message, c.phone], visit: [c.scheduledAt, c.note], booking: [c.offerAmount, c.moveInDate, c.note] }[this.kind];
    Object.values(c).filter((control) => !(used as unknown[]).includes(control)).forEach((control) => control.disable());
  }

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.send().subscribe({
      next: () => { this.toastr.success(this.copy.done); this.sent.emit(); },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }

  private send(): Observable<unknown> {
    const v = this.form.getRawValue();
    const property = this.property.id;
    if (this.kind === 'enquiry') return this.crm.enquire({ property, message: v.message, phone: v.phone });
    if (this.kind === 'visit') return this.crm.requestVisit({ property, scheduledAt: new Date(v.scheduledAt).toISOString(), buyerNote: v.note });
    return this.crm.requestBooking({ property, offerAmount: v.offerAmount, note: v.note, ...(v.moveInDate && { moveInDate: new Date(v.moveInDate).toISOString() }) });
  }
}
