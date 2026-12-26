import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { takeUntil } from 'rxjs';
import { Booking, Rental, RentalSummary } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { RentalService } from '../../core/services/rental.service';
import { monthName } from '../../shared/helpers/download';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({ selector: 'ep-rental-list', templateUrl: './rental-list.component.html' })
export class RentalListComponent extends PagedList<Rental> implements OnInit {
  readonly title: string = this.route.snapshot.data['title'];
  readonly isBuyer = this.auth.role === 'BUYER';
  readonly canManage = this.auth.can('rentals:manage');
  summary?: RentalSummary;
  awaiting: Booking[] = [];
  months: string[] = [];
  income: number[] = [];

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private rentals: RentalService) { super(route, router); }

  protected fetch(filters: Params) { return this.rentals.list(filters); }

  override ngOnInit(): void {
    super.ngOnInit();
    if (!this.canManage) return;
    this.rentals.summary().pipe(takeUntil(this.destroy$)).subscribe({
      next: (s) => {
        this.summary = s;
        this.months = s.income.map((m) => monthName(m.month));
        this.income = s.income.map((m) => m.total);
      },
      error: () => undefined,
    });
    this.rentals.awaitingAgreement().pipe(takeUntil(this.destroy$)).subscribe({ next: (list) => (this.awaiting = list), error: () => undefined });
  }
}
