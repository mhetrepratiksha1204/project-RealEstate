import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { PropertyListComponent } from './property-list.component';
import { PropertyFormComponent } from './property-form.component';
import { PropertyDetailComponent } from './property-detail.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: PropertyListComponent },
      { path: 'new', component: PropertyFormComponent, data: { title: 'Add property' } },
      { path: ':id', component: PropertyDetailComponent, data: { title: 'Property details' } },
      { path: ':id/edit', component: PropertyFormComponent, data: { title: 'Edit property' } },
    ]),
  ],
  declarations: [PropertyListComponent, PropertyFormComponent, PropertyDetailComponent],
})
export class PropertiesModule {}
