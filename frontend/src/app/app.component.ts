import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, Observable, startWith, take } from 'rxjs';
import { ApiService } from './core/services/api.service';

@Component({
  selector: 'ep-root',
  template: `
    <div class="boot" *ngIf="starting$ | async">
      <img src="assets/logo.svg" alt="" width="52" height="52">
      <p class="sr-only" role="status">Loading REAL ESTATE</p>
      <ep-wait-hint [waiting]="true"></ep-wait-hint>
    </div>
    <router-outlet></router-outlet>
  `,
})
export class AppComponent implements OnInit {
  /** True until the first page is ready, which includes restoring the session from the API. */
  readonly starting$: Observable<boolean> = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd), take(1), map(() => false), startWith(true)
  );

  constructor(private router: Router, private api: ApiService) {}

  /** Wakes a sleeping API while the visitor is still typing their password. */
  ngOnInit(): void { this.api.get('health').subscribe({ error: () => undefined }); }
}
