import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { ValuationComponent } from './valuation.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: ValuationComponent },
    ]),
  ],
  declarations: [ValuationComponent],
})
export class ValuationModule {}
