import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { MarketplaceComponent } from './marketplace.component';
import { ListingComponent } from './listing.component';
import { RequestFormComponent } from './request-form.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: MarketplaceComponent },
      { path: ':id', component: ListingComponent, data: { title: 'Property' } },
    ]),
  ],
  declarations: [MarketplaceComponent, ListingComponent, RequestFormComponent],
})
export class MarketplaceModule {}
