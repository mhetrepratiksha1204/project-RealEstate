import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { LeadListComponent } from './lead-list.component';
import { LeadDetailComponent } from './lead-detail.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: LeadListComponent },
      { path: ':id', component: LeadDetailComponent, data: { title: 'Lead details' } },
    ]),
  ],
  declarations: [LeadListComponent, LeadDetailComponent],
})
export class LeadsModule {}
