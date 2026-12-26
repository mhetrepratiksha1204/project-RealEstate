import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';
import { AgentLayoutComponent } from './agent-layout/agent-layout.component';
import { BuyerLayoutComponent } from './buyer-layout/buyer-layout.component';
import { SellerLayoutComponent } from './seller-layout/seller-layout.component';
import { ShellComponent } from './shell/shell.component';

@NgModule({
  imports: [SharedModule],
  declarations: [ShellComponent, AdminLayoutComponent, AgentLayoutComponent, BuyerLayoutComponent, SellerLayoutComponent],
})
export class LayoutsModule {}
