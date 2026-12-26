import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PageMeta } from '../../core/models';

@Component({
  selector: 'ep-pagination',
  template: `
    <nav class="pager" *ngIf="meta.total > 0" aria-label="Pages">
      <span>{{ (meta.page - 1) * meta.limit + 1 }}–{{ last }} of {{ meta.total }}</span>
      <div *ngIf="meta.pages > 1">
        <button type="button" class="btn btn-light btn-sm" [disabled]="meta.page <= 1" (click)="change.emit(meta.page - 1)">Previous</button>
        <button type="button" class="btn btn-light btn-sm" [disabled]="meta.page >= meta.pages" (click)="change.emit(meta.page + 1)">Next</button>
      </div>
    </nav>
  `,
})
export class PaginationComponent {
  @Input() meta!: PageMeta;
  @Output() change = new EventEmitter<number>();
  get last(): number { return Math.min(this.meta.page * this.meta.limit, this.meta.total); }
}
