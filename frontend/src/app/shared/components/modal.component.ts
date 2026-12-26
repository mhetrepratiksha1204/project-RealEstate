import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, Output, ViewChild } from '@angular/core';

let nextId = 0;

/** Render with *ngIf. Closes on Escape, the backdrop or the close button, and returns focus. */
@Component({
  selector: 'ep-modal',
  template: `
    <div class="modal-backdrop-ep" (mousedown)="closed.emit()">
      <section #panel class="modal-panel" role="dialog" aria-modal="true" [attr.aria-labelledby]="titleId" tabindex="-1" (mousedown)="$event.stopPropagation()">
        <header>
          <h2 [id]="titleId">{{ heading }}</h2>
          <button type="button" class="icon-btn" aria-label="Close" (click)="closed.emit()"><i class="fa-solid fa-xmark"></i></button>
        </header>
        <ng-content></ng-content>
      </section>
    </div>
  `,
})
export class ModalComponent implements AfterViewInit, OnDestroy {
  @Input() heading = '';
  @Output() closed = new EventEmitter<void>();
  @ViewChild('panel') panel!: ElementRef<HTMLElement>;
  readonly titleId = `modal-title-${nextId++}`;
  private readonly opener = document.activeElement as HTMLElement | null;

  ngAfterViewInit(): void {
    const first = this.panel.nativeElement.querySelector<HTMLElement>('input, select, textarea');
    (first ?? this.panel.nativeElement).focus();
  }
  ngOnDestroy(): void { this.opener?.focus(); }

  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.closed.emit();
    if (event.key !== 'Tab') return;
    const items = Array.from(this.panel.nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, textarea, a[href]'));
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? items[items.length - 1] : items[0]).focus();
    }
  }
}
