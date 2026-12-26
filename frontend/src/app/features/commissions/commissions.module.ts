import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { CommissionListComponent } from './commission-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: CommissionListComponent },
    ]),
  ],
  declarations: [CommissionListComponent],
})
export class CommissionsModule {}
