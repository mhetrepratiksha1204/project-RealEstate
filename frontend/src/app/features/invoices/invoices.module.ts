import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { InvoiceListComponent } from './invoice-list.component';
import { InvoiceDetailComponent } from './invoice-detail.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: InvoiceListComponent },
      { path: ':id', component: InvoiceDetailComponent, data: { title: 'Invoice' } },
    ]),
  ],
  declarations: [InvoiceListComponent, InvoiceDetailComponent],
})
export class InvoicesModule {}
