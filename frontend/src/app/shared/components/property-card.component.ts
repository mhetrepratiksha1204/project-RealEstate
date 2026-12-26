import { Component, Input } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { MAX_COMPARE } from '../../core/constants';
import { Property } from '../../core/models';
import { MarketplaceService } from '../../core/services/marketplace.service';

@Component({
  selector: 'ep-property-card',
  templateUrl: './property-card.component.html',
})
export class PropertyCardComponent {
  @Input() property!: Property;
  @Input() link: string[] = [];
  /** Shows save and compare controls. */
  @Input() buyer = false;
  readonly saved$ = this.marketplace.saved$;
  readonly compared$ = this.marketplace.compared$;

  constructor(private marketplace: MarketplaceService, private toastr: ToastrService) {}

  toggleSaved(): void {
    this.marketplace.toggleSaved(this.property.id).subscribe({
      next: (saved) => this.toastr.success(saved ? 'Saved to your wishlist' : 'Removed from your wishlist'),
      error: () => undefined,
    });
  }

  toggleCompare(event: Event): void {
    if (!this.marketplace.toggleCompare(this.property.id)) {
      (event.target as HTMLInputElement).checked = false;
      this.toastr.info(`You can compare up to ${MAX_COMPARE} properties`);
    }
  }
}
