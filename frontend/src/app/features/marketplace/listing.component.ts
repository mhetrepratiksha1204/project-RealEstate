import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Subject, takeUntil } from 'rxjs';
import { AppError, PropertyDetail } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { MarketplaceService } from '../../core/services/marketplace.service';
import { RequestKind } from './request-form.component';

@Component({ selector: 'ep-listing', templateUrl: './listing.component.html' })
export class ListingComponent implements OnInit, OnDestroy {
  detail?: PropertyDetail;
  photo = 0;
  loading = true;
  error = '';
  request: RequestKind | null = null;
  readonly saved$ = this.marketplace.saved$;
  private id = '';
  private readonly destroy$ = new Subject<void>();

  constructor(public auth: AuthService, private route: ActivatedRoute, private marketplace: MarketplaceService, private toastr: ToastrService) {}

  get hasOpenEnquiry(): boolean { return !!this.detail?.lead && !['LOST', 'CONVERTED'].includes(this.detail.lead.stage); }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.id = params.get('id') ?? '';
      this.photo = 0;
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading = !this.detail || this.detail.property.id !== this.id;
    this.error = '';
    this.marketplace.detail(this.id).subscribe({
      next: (detail) => { this.detail = detail; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  toggleSaved(): void {
    this.marketplace.toggleSaved(this.id).subscribe({
      next: (saved) => this.toastr.success(saved ? 'Saved to your wishlist' : 'Removed from your wishlist'),
      error: () => undefined,
    });
  }

  sent(): void {
    this.request = null;
    this.load();
  }
}
