import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { ReviewListComponent } from './review-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: ReviewListComponent },
    ]),
  ],
  declarations: [ReviewListComponent],
})
export class ReviewsModule {}
