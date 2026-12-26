import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { booking, text, userWith } from '../../../testing';
import { Booking, Property, RoleKey } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CrmService } from '../../core/services/crm.service';
import { DialogService } from '../../core/services/dialog.service';
import { SharedModule } from '../../shared/shared.module';
import { BookingListComponent } from './booking-list.component';

describe('BookingListComponent', () => {
  let fixture: ComponentFixture<BookingListComponent>;
  const crm = jasmine.createSpyObj<CrmService>('CrmService', ['bookings', 'reviewBooking']);
  const dialog = jasmine.createSpyObj<DialogService>('DialogService', ['amount']);
  const invoice = (status: 'DUE' | 'PAID') => ({ id: 'i1', number: 'INV-1', status, total: 50_000 });

  const show = (role: RoleKey, permissions: string[], item: Booking) => {
    crm.bookings.and.returnValue(of({ items: [item], meta: { page: 1, limit: 10, total: 1, pages: 1 } }));
    const { role: userRole } = userWith(role, permissions);
    TestBed.configureTestingModule({
      imports: [SharedModule, RouterTestingModule], declarations: [BookingListComponent],
      providers: [
        { provide: AuthService, useValue: { role, home: `/${role.toLowerCase()}`, can: (p: string) => userRole.permissions.includes(p) } },
        { provide: CrmService, useValue: crm }, { provide: DialogService, useValue: dialog }, { provide: ToastrService, useValue: { success: () => undefined } },
      ],
    });
    fixture = TestBed.createComponent(BookingListComponent);
    fixture.detectChanges();
    return text(fixture.nativeElement.querySelector('tbody'));
  };
  const actions = () => Array.from(fixture.nativeElement.querySelectorAll('.actions .btn') as NodeListOf<HTMLElement>).map(text);
  const owner = ['bookings:review', 'payments:read'];

  it('lets an owner confirm only after the invoice is paid', () => {
    const row = show('SELLER', owner, booking({ status: 'APPROVED', invoice: invoice('DUE') }));
    expect(row).toContain('Waiting for payment');
    expect(actions()).toEqual(['Invoice']);
  });

  it('offers Confirm once paid', () => {
    show('SELLER', owner, booking({ status: 'APPROVED', invoice: invoice('PAID') }));
    expect(actions()).toEqual(['Confirm', 'Invoice']);
  });

  it('offers a buyer Pay now, and no cancel after paying', () => {
    show('BUYER', ['payments:read'], booking({ status: 'APPROVED', invoice: invoice('DUE') }));
    expect(actions()).toEqual(['Pay now', 'Cancel']);
    TestBed.resetTestingModule();
    show('BUYER', ['payments:read'], booking({ status: 'APPROVED', invoice: invoice('PAID') }));
    expect(actions()).toEqual(['Invoice']);
  });

  it('suggests 1% for a sale and two months for a rental', () => {
    dialog.amount.and.returnValue(of(1));
    crm.reviewBooking.and.returnValue(of(booking()));
    show('SELLER', owner, booking());
    fixture.componentInstance.approve(booking());
    expect(dialog.amount.calls.mostRecent().args[3]).toBe(50_000);
    fixture.componentInstance.approve(booking({ offerAmount: 30_000, property: { title: 'Flat', listingType: 'RENT' } as Property }));
    expect(dialog.amount.calls.mostRecent().args[3]).toBe(60_000);
  });
});
