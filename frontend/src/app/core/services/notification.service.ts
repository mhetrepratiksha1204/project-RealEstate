import { Injectable } from '@angular/core';
import { BehaviorSubject, catchError, EMPTY, filter, Observable, switchMap, tap, timer } from 'rxjs';
import { AppNotification, DashboardData, Page, Query } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly unread = new BehaviorSubject(0);
  readonly unread$ = this.unread.asObservable();

  constructor(private api: ApiService) {}

  /** Refreshes the unread count each minute while the tab is visible. Runs while subscribed. */
  poll(): Observable<Page<AppNotification>> {
    return timer(0, 60_000).pipe(
      filter(() => !document.hidden),
      switchMap(() => this.list({ limit: 6 }).pipe(catchError(() => EMPTY)))
    );
  }

  list(query: Query): Observable<Page<AppNotification>> {
    return this.api.page<AppNotification>('notifications', query).pipe(tap((p) => this.unread.next(p.meta.unread ?? 0)));
  }

  markRead(item: AppNotification): Observable<AppNotification> {
    return this.api.patch<AppNotification>(`notifications/${item.id}/read`).pipe(tap(() => this.unread.next(Math.max(0, this.unread.value - 1))));
  }

  markAllRead(): Observable<void> {
    return this.api.patch<void>('notifications/read-all').pipe(tap(() => this.unread.next(0)));
  }

  dashboard(): Observable<DashboardData> { return this.api.get('dashboard'); }
}
