import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { RentalListComponent } from './rental-list.component';
import { RentalFormComponent } from './rental-form.component';
import { RentalDetailComponent } from './rental-detail.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: RentalListComponent },
      { path: 'new', component: RentalFormComponent, data: { title: 'New agreement' } },
      { path: ':id', component: RentalDetailComponent, data: { title: 'Rental agreement' } },
    ]),
  ],
  declarations: [RentalListComponent, RentalFormComponent, RentalDetailComponent],
})
export class RentalsModule {}
