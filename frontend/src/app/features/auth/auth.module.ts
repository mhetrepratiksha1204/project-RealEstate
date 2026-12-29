import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { LoginComponent } from './login.component';
import { RegisterComponent } from './register.component';
import { AuthFrameComponent } from './auth-frame.component';
@NgModule({
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      { path: 'login', component: LoginComponent, title: 'Sign in · REAL ESTATE' },
      { path: 'register', component: RegisterComponent, title: 'Create account · REAL ESTATE' },
    ]),
  ],
  declarations: [AuthFrameComponent, LoginComponent, RegisterComponent],
})
export class AuthModule {}
