import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { DocumentListComponent } from './document-list.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: DocumentListComponent },
    ]),
  ],
  declarations: [DocumentListComponent],
})
export class DocumentsModule {}
