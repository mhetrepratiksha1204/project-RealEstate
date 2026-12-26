import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { ComparisonComponent } from './comparison.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: ComparisonComponent },
    ]),
  ],
  declarations: [ComparisonComponent],
})
export class ComparisonModule {}
