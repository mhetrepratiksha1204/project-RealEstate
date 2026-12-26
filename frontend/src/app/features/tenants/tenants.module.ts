import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { TenantListComponent } from './tenant-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: TenantListComponent },
    ]),
  ],
  declarations: [TenantListComponent],
})
export class TenantsModule {}
