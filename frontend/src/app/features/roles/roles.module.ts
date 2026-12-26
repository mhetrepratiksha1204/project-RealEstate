import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { RolesComponent } from './roles.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: RolesComponent },
    ]),
  ],
  declarations: [RolesComponent],
})
export class RolesModule {}
