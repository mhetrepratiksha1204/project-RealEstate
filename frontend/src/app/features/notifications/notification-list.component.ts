import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { AppNotification } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({
  selector: 'ep-notification-list',
  template: `
    <ep-page-header heading="Notifications">
      <button type="button" class="btn btn-light" *ngIf="unread$ | async" (click)="readAll()">Mark all as read</button>
    </ep-page-header>
    <section class="panel panel-table">
      <ep-state [loading]="loading" [error]="error" [empty]="!items.length" icon="fa-bell" emptyTitle="You're all caught up" emptyText="Approvals, enquiries, visits and bookings show here." (retry)="reload()">
        <button type="button" class="notice" *ngFor="let item of items" [class.unread]="!item.readAt" (click)="open(item)">
          <i class="fa-solid {{ item.icon }}" aria-hidden="true"></i>
          <span><strong>{{ item.title }}</strong><small>{{ item.message }}</small></span><small>{{ item.createdAt | timeAgo }}</small>
        </button>
        <ep-pagination [meta]="meta" (change)="goTo($event)"></ep-pagination>
      </ep-state>
    </section>
  `,
})
export class NotificationListComponent extends PagedList<AppNotification> {
  readonly unread$ = this.notifications.unread$;

  constructor(route: ActivatedRoute, router: Router, private auth: AuthService, private notifications: NotificationService) { super(route, router); }

  protected fetch(filters: Params) { return this.notifications.list(filters); }
  readAll(): void { this.notifications.markAllRead().subscribe({ next: () => this.reload(), error: () => undefined }); }
  open(item: AppNotification): void {
    if (!item.readAt) this.notifications.markRead(item).subscribe({ error: () => undefined });
    this.router.navigateByUrl(`${this.auth.home}/${item.link}`);
  }
}
