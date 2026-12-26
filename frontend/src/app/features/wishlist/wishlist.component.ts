import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { AppError, Property } from '../../core/models';
import { MarketplaceService } from '../../core/services/marketplace.service';

@Component({
  selector: 'ep-wishlist',
  template: `
    <ep-page-header heading="Wishlist" description="Properties you saved. We hide any the owner takes down."></ep-page-header>
    <ep-state [loading]="loading" [error]="error" [empty]="!items.length" icon="fa-heart" emptyTitle="No saved properties" emptyText="Tap the heart on a property to keep it here." (retry)="load()">
      <a empty-action routerLink="/buyer/marketplace" class="btn btn-primary">Browse properties</a>
      <div class="property-grid"><ep-property-card *ngFor="let p of items" [property]="p" [buyer]="true" [link]="['/buyer/marketplace', p.id]"></ep-property-card></div>
    </ep-state>
  `,
})
export class WishlistComponent implements OnInit, OnDestroy {
  items: Property[] = [];
  loading = true;
  error = '';
  private readonly destroy$ = new Subject<void>();

  constructor(private marketplace: MarketplaceService) {}

  ngOnInit(): void {
    this.load();
    this.marketplace.saved$.pipe(takeUntil(this.destroy$)).subscribe((ids) => (this.items = this.items.filter((p) => ids.has(p.id))));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.marketplace.wishlist().subscribe({
      next: (items) => { this.items = items; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }
}
