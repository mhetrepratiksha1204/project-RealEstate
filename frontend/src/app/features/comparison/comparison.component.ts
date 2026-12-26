import { Component, OnDestroy, OnInit } from '@angular/core';
import { BehaviorSubject, catchError, combineLatest, of, Subject, switchMap, takeUntil } from 'rxjs';
import { AppError, Property } from '../../core/models';
import { MarketplaceService } from '../../core/services/marketplace.service';

@Component({ selector: 'ep-comparison', templateUrl: './comparison.component.html' })
export class ComparisonComponent implements OnInit, OnDestroy {
  items: Property[] = [];
  loading = true;
  error = '';
  private readonly reload$ = new BehaviorSubject<void>(undefined);
  private readonly destroy$ = new Subject<void>();

  constructor(private marketplace: MarketplaceService) {}

  get amenities(): string[] { return [...new Set(this.items.flatMap((p) => p.amenities))].sort(); }

  ngOnInit(): void {
    combineLatest([this.marketplace.compared$, this.reload$]).pipe(
      switchMap(([ids]) => {
        this.error = '';
        return ids.length
          ? this.marketplace.compareProperties(ids).pipe(catchError((err: AppError) => { this.error = err.message; return of([]); }))
          : of([]);
      }),
      takeUntil(this.destroy$)
    ).subscribe((items) => { this.items = items; this.loading = false; });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  reload(): void { this.loading = true; this.reload$.next(); }
  remove(id: string): void { this.marketplace.toggleCompare(id); }
}
