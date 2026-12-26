import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { FollowUpListComponent } from './follow-up-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: FollowUpListComponent },
    ]),
  ],
  declarations: [FollowUpListComponent],
})
export class FollowUpsModule {}
