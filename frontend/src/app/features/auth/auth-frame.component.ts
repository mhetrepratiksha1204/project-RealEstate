import { Component, Input } from '@angular/core';

@Component({
  selector: 'ep-auth-frame',
  template: `
    <main class="auth">
      <section class="auth-form">
        <div class="brand"><img src="assets/logo-sign-in.svg" alt="" width="34" height="34"><span>REAL ESTATE</span></div>
        <div class="auth-body"><h1>{{ heading }}</h1><p class="text-muted">{{ description }}</p><ng-content></ng-content></div>
      </section>
      <div class="auth-photo" aria-hidden="true"></div>
    </main>
  `,
})
export class AuthFrameComponent {
  @Input() heading = '';
  @Input() description = '';
}
