import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, startWith, Subject, takeUntil } from 'rxjs';
import { NavItem } from '../../core/constants';
import { AppNotification } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

const COLLAPSED_KEY = 'estatepro.sidebar';

/** Sidebar, top bar and content frame shared by the four role layouts. */
@Component({ selector: 'ep-shell', templateUrl: './shell.component.html' })
export class ShellComponent implements OnInit, OnDestroy {
  @Input() nav: NavItem[] = [];
  collapsed = localStorage.getItem(COLLAPSED_KEY) === 'collapsed';
  mobileOpen = false;
  menu: 'notifications' | 'profile' | null = null;
  crumbs: { label: string; url: string }[] = [];
  recent: AppNotification[] = [];
  readonly unread$ = this.notifications.unread$;
  private readonly destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService, private router: Router, private route: ActivatedRoute, private title: Title, private notifications: NotificationService
  ) {}

  ngOnInit(): void {
    this.nav = this.nav.filter((item) => !item.permission || this.auth.can(item.permission));
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), startWith(null), takeUntil(this.destroy$)).subscribe(() => {
      this.mobileOpen = false;
      this.menu = null;
      this.updateCrumbs();
    });
    this.notifications.poll().pipe(takeUntil(this.destroy$)).subscribe((page) => (this.recent = page.items));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleSidebar(): void {
    if (window.innerWidth < 992) {
      this.mobileOpen = !this.mobileOpen;
      return;
    }
    this.collapsed = !this.collapsed;
    localStorage.setItem(COLLAPSED_KEY, this.collapsed ? 'collapsed' : 'open');
  }

  toggleMenu(menu: 'notifications' | 'profile'): void { this.menu = this.menu === menu ? null : menu; }
  close(menu: 'notifications' | 'profile'): void { if (this.menu === menu) this.menu = null; }

  search(input: HTMLInputElement): void {
    const q = input.value.trim();
    if (!q) return;
    this.router.navigate([this.auth.home, this.auth.role === 'BUYER' ? 'marketplace' : 'properties'], { queryParams: { q } });
    input.value = '';
  }

  open(item: AppNotification): void {
    if (!item.readAt) {
      this.notifications.markRead(item).subscribe({ error: () => undefined });
      item.readAt = new Date().toISOString();
    }
    this.menu = null;
    this.router.navigateByUrl(`${this.auth.home}/${item.link}`);
  }

  private updateCrumbs(): void {
    const crumbs: { label: string; url: string }[] = [];
    let url = this.auth.home;
    let node = this.route.snapshot.firstChild;
    while (node) {
      if (node.url.length) url += `/${node.url.map((s) => s.path).join('/')}`;
      const label = node.data['title'];
      if (label && crumbs[crumbs.length - 1]?.label !== label) crumbs.push({ label, url });
      node = node.firstChild;
    }
    this.crumbs = crumbs;
    this.title.setTitle(`${crumbs[crumbs.length - 1]?.label ?? 'Home'} · REAL ESTATE`);
  }
}
