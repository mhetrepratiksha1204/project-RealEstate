import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { PipelineComponent } from './pipeline.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: PipelineComponent },
    ]),
  ],
  declarations: [PipelineComponent],
})
export class CrmModule {}
