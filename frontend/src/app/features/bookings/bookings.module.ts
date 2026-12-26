import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { BookingListComponent } from './booking-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: BookingListComponent },
    ]),
  ],
  declarations: [BookingListComponent],
})
export class BookingsModule {}
