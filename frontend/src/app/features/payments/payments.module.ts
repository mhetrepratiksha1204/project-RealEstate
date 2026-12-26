import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { PaymentListComponent } from './payment-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: PaymentListComponent },
    ]),
  ],
  declarations: [PaymentListComponent],
})
export class PaymentsModule {}
