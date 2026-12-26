import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { UserListComponent } from './user-list.component';
import { UserFormComponent } from './user-form.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: UserListComponent },
    ]),
  ],
  declarations: [UserListComponent, UserFormComponent],
})
export class UsersModule {}
