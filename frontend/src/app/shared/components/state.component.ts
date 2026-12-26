import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Shows a loading, error or empty state, or the projected content when there is data. */
@Component({
  selector: 'ep-state',
  template: `
    <div *ngIf="loading" class="skeletons" role="status" aria-label="Loading">
      <div class="skeleton" *ngFor="let row of [1, 2, 3, 4]"></div>
    </div>
    <div *ngIf="!loading && error" class="state" role="alert">
      <i class="fa-solid fa-triangle-exclamation text-danger" aria-hidden="true"></i>
      <h2>This didn't load</h2>
      <p>{{ error }}</p>
      <button type="button" class="btn btn-outline-primary" (click)="retry.emit()">Try again</button>
    </div>
    <div *ngIf="!loading && !error && empty" class="state">
      <i class="fa-solid {{ icon }}" aria-hidden="true"></i>
      <h2>{{ emptyTitle }}</h2>
      <p>{{ emptyText }}</p>
      <ng-content select="[empty-action]"></ng-content>
    </div>
    <ng-container *ngIf="!loading && !error && !empty"><ng-content></ng-content></ng-container>
  `,
})
export class StateComponent {
  @Input() loading = false;
  @Input() error = '';
  @Input() empty = false;
  @Input() icon = 'fa-inbox';
  @Input() emptyTitle = 'Nothing here yet';
  @Input() emptyText = '';
  @Output() retry = new EventEmitter<void>();
}
