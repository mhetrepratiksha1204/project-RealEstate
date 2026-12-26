import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { NotificationListComponent } from './notification-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: NotificationListComponent },
    ]),
  ],
  declarations: [NotificationListComponent],
})
export class NotificationsModule {}
