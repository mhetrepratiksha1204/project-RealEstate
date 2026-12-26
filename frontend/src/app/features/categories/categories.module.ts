import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { CategoriesComponent } from './categories.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: CategoriesComponent },
    ]),
  ],
  declarations: [CategoriesComponent],
})
export class CategoriesModule {}
