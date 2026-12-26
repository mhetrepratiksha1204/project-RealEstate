import { Component } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'ep-not-found',
  template: `
    <section class="state not-found">
      <i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>
      <h1>Page not found</h1>
      <p>The address may be mistyped, or the page may have moved.</p>
      <a class="btn btn-primary" [routerLink]="auth.home">{{ auth.role ? 'Go to dashboard' : 'Go to sign in' }}</a>
    </section>
  `,
})
export class NotFoundComponent {
  constructor(public auth: AuthService) {}
}
