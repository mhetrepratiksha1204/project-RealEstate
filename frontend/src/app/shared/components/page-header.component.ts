import { Component, Input } from '@angular/core';

@Component({
  selector: 'ep-page-header',
  template: `
    <header class="page-header">
      <div>
        <h1>{{ heading }}</h1>
        <p *ngIf="description">{{ description }}</p>
      </div>
      <div class="page-actions"><ng-content></ng-content></div>
    </header>
  `,
})
export class PageHeaderComponent {
  @Input() heading = '';
  @Input() description = '';
}
