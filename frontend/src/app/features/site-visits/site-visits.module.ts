import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { VisitListComponent } from './visit-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: VisitListComponent },
    ]),
  ],
  declarations: [VisitListComponent],
})
export class SiteVisitsModule {}
