import { Component, Input } from '@angular/core';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
const TONES: Record<string, [Tone, string]> = {
  DRAFT: ['neutral', 'fa-pen'], PENDING: ['warning', 'fa-clock'], APPROVED: ['success', 'fa-check'], REJECTED: ['danger', 'fa-xmark'],
  AVAILABLE: ['success', 'fa-check'], RESERVED: ['warning', 'fa-lock'], SOLD: ['neutral', 'fa-key'], RENTED: ['neutral', 'fa-key'],
  NEW: ['info', 'fa-star'], CONTACTED: ['info', 'fa-phone'], QUALIFIED: ['info', 'fa-user-check'], SITE_VISIT: ['info', 'fa-location-dot'],
  NEGOTIATION: ['warning', 'fa-handshake'], CONVERTED: ['success', 'fa-check'], LOST: ['danger', 'fa-xmark'],
  REQUESTED: ['warning', 'fa-clock'], CONFIRMED: ['success', 'fa-check'], RESCHEDULED: ['info', 'fa-rotate'],
  DUE: ['warning', 'fa-clock'], OVERDUE: ['danger', 'fa-triangle-exclamation'], PAID: ['success', 'fa-check'], VOID: ['neutral', 'fa-ban'], REFUNDED: ['neutral', 'fa-rotate-left'],
  VERIFIED: ['success', 'fa-check'], ENDED: ['neutral', 'fa-flag-checkered'], OPEN: ['warning', 'fa-circle-exclamation'], IN_PROGRESS: ['info', 'fa-screwdriver-wrench'],
  RESOLVED: ['success', 'fa-check'], HIGH: ['danger', 'fa-arrow-up'], MEDIUM: ['warning', 'fa-minus'], LOW: ['neutral', 'fa-arrow-down'],
  HIDDEN: ['neutral', 'fa-eye-slash'], PUBLISHED: ['success', 'fa-eye'],
  COMPLETED: ['neutral', 'fa-flag-checkered'], CANCELLED: ['danger', 'fa-ban'], ACTIVE: ['success', 'fa-check'], INACTIVE: ['neutral', 'fa-ban'],
};

@Component({
  selector: 'ep-status',
  template: `<span class="status status-{{ tone[0] }}"><i class="fa-solid {{ tone[1] }}" aria-hidden="true"></i>{{ value | label }}</span>`,
})
export class StatusComponent {
  @Input() value = '';
  get tone(): [Tone, string] { return TONES[this.value] ?? ['neutral', 'fa-circle']; }
}
