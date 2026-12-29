import { Component, OnInit } from '@angular/core';
import { AppError, DashboardData, RoleKey } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { LabelPipe } from '../../shared/pipes';

const COPY: Record<RoleKey, { description: string; listings: string }> = {
  ADMIN: { description: 'Listings, leads and bookings across the platform.', listings: 'Waiting for your approval' },
  AGENT: { description: 'Your leads, visits and follow-ups.', listings: '' },
  BUYER: { description: 'Your search, visits and booking requests.', listings: 'New on REAL ESTATE' },
  SELLER: { description: 'How your listings are doing.', listings: 'Your latest listings' },
};

@Component({ selector: 'ep-dashboard', templateUrl: './dashboard.component.html' })
export class DashboardComponent implements OnInit {
  data?: DashboardData;
  loading = true;
  error = '';
  stageLabels: string[] = [];
  stageValues: number[] = [];
  monthLabels: string[] = [];
  monthValues: number[] = [];
  readonly role = this.auth.role as RoleKey;
  readonly copy = COPY[this.role];

  constructor(public auth: AuthService, private notifications: NotificationService) {}

  get openTasks() { return this.data?.tasks.filter((t) => t.count > 0) ?? []; }
  get listingPath(): string { return `${this.auth.home}/${this.role === 'BUYER' ? 'marketplace' : 'properties'}`; }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.notifications.dashboard().subscribe({
      next: (data) => {
        const label = new LabelPipe();
        this.data = data;
        this.stageLabels = (data.stages ?? []).map((s) => label.transform(s.stage));
        this.stageValues = (data.stages ?? []).map((s) => s.total);
        this.monthLabels = (data.enquiries ?? []).map((m) => new Date(`${m.month}-15`).toLocaleDateString('en-IN', { month: 'short' }));
        this.monthValues = (data.enquiries ?? []).map((m) => m.total);
        this.loading = false;
      },
      error: (err: AppError) => {
        this.error = err.message;
        this.loading = false;
      },
    });
  }
}
