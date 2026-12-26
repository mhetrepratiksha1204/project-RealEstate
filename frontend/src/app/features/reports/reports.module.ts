import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { ReportsComponent } from './reports.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: ReportsComponent },
    ]),
  ],
  declarations: [ReportsComponent],
})
export class ReportsModule {}
