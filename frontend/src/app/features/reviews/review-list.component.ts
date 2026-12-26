import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AppError, Property, Review } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { InsightService } from '../../core/services/insight.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { PagedList } from '../../shared/helpers/paged-list';
import { notBlank } from '../../shared/validators';

@Component({ selector: 'ep-review-list', templateUrl: './review-list.component.html' })
export class ReviewListComponent extends PagedList<Review> implements OnInit {
  readonly canCreate = this.auth.can('reviews:create');
  readonly canModerate = this.auth.can('reviews:moderate');
  reviewable: Property[] = [];
  reviewing: Property | null = null;
  saving = false;
  readonly form = this.fb.nonNullable.group({
    rating: [0, Validators.min(1)],
    agentRating: [0],
    comment: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000), notBlank]],
  });

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private fb: FormBuilder, private insight: InsightService, private toastr: ToastrService) { super(route, router); }

  protected fetch(filters: Params) { return this.insight.reviews(filters); }

  override ngOnInit(): void {
    super.ngOnInit();
    this.loadReviewable();
  }

  open(property: Property): void { this.form.reset(); this.reviewing = property; }

  submit(): void {
    if (!this.reviewing || !readyToSubmit(this.form)) return;
    this.saving = true;
    const { rating, agentRating, comment } = this.form.getRawValue();
    this.insight.addReview({ property: this.reviewing.id, rating, comment, ...(agentRating && { agentRating }) }).subscribe({
      next: () => { this.saving = false; this.reviewing = null; this.toastr.success('Review published'); this.reload(); this.loadReviewable(); },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }

  toggle(review: Review): void {
    this.insight.hideReview(review.id, !review.hidden).subscribe({ next: (r) => { review.hidden = r.hidden; this.toastr.success(r.hidden ? 'Review hidden from buyers' : 'Review visible again'); }, error: () => undefined });
  }

  private loadReviewable(): void {
    if (this.canCreate) this.insight.reviewable().subscribe({ next: (list) => (this.reviewable = list), error: () => undefined });
  }
}
