import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Observable, switchMap } from 'rxjs';
import { RENT_DEPOSIT_MONTHS, SALE_BOOKING_PERCENT } from '../../core/constants';
import { Booking, BookingStatus } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { DialogService } from '../../core/services/dialog.service';
import { PagedList } from '../../shared/helpers/paged-list';
import { MoneyPipe } from '../../shared/pipes';

@Component({ selector: 'ep-booking-list', templateUrl: './booking-list.component.html' })
export class BookingListComponent extends PagedList<Booking> {
  readonly statuses: BookingStatus[] = ['REQUESTED', 'APPROVED', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'];
  readonly canReview = this.auth.can('bookings:review');
  readonly canCancel = this.auth.role === 'BUYER' || this.auth.role === 'ADMIN';

  constructor(
    route: ActivatedRoute, router: Router, public auth: AuthService,
    private crm: CrmService, private dialog: DialogService, private toastr: ToastrService
  ) { super(route, router); }

  protected fetch(filters: Params) { return this.crm.bookings(filters); }

  approve(b: Booking): void {
    const rent = b.property.listingType === 'RENT';
    const suggested = Math.max(1, Math.round(rent ? b.offerAmount * RENT_DEPOSIT_MONTHS : (b.offerAmount * SALE_BOOKING_PERCENT) / 100));
    const text = `${b.buyer.name} offers ${new MoneyPipe().transform(b.offerAmount, b.property.listingType)}. Approving reserves the property and sends an invoice for the amount below.`;
    this.run(
      this.dialog.amount('Approve this booking?', text, rent ? 'Security deposit (₹)' : 'Booking amount (₹)', suggested, 'Approve')
        .pipe(switchMap((bookingAmount) => this.crm.reviewBooking(b.id, 'APPROVED', { bookingAmount }))),
      'Booking approved and invoice sent'
    );
  }
  reject(b: Booking): void {
    this.run(this.dialog.reason('Reject this booking', 'The buyer sees this reason.', 'Reject').pipe(switchMap((reason) => this.crm.reviewBooking(b.id, 'REJECTED', { reason }))), 'Booking rejected');
  }
  confirm(b: Booking): void {
    const state = b.property.listingType === 'RENT' ? 'rented' : 'sold';
    this.run(this.dialog.confirm('Confirm this booking?', `The property will be marked as ${state} and other requests for it rejected.`, 'Confirm booking').pipe(switchMap(() => this.crm.confirmBooking(b.id))), 'Booking confirmed');
  }
  cancel(b: Booking): void {
    this.run(this.dialog.confirm('Cancel this booking?', `${b.reference} · ${b.property.title}`, 'Cancel booking', true).pipe(switchMap(() => this.crm.cancelBooking(b.id))), 'Booking cancelled');
  }

  private run(action: Observable<unknown>, message: string): void {
    action.subscribe({ next: () => { this.toastr.success(message); this.reload(); }, error: () => undefined });
  }
}
