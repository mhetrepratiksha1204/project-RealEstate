import { Component, Input, OnDestroy } from '@angular/core';

/** Explains a long wait. Free hosting puts the API to sleep, and waking it can take a minute. */
@Component({
  selector: 'ep-wait-hint',
  template: `<p class="wait-hint" role="status" *ngIf="slow">The server is starting up. This can take up to a minute.</p>`,
})
export class WaitHintComponent implements OnDestroy {
  slow = false;
  private timer?: ReturnType<typeof setTimeout>;

  @Input() set waiting(waiting: boolean) {
    clearTimeout(this.timer);
    this.slow = false;
    if (waiting) this.timer = setTimeout(() => (this.slow = true), 4000);
  }

  ngOnDestroy(): void { clearTimeout(this.timer); }
}
