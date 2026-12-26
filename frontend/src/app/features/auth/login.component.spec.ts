import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { text, userWith } from '../../../testing';
import { AuthService } from '../../core/services/auth.service';
import { SharedModule } from '../../shared/shared.module';
import { AuthFrameComponent } from './auth-frame.component';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  const auth = { login: jasmine.createSpy('login'), home: '/buyer' };
  const submit = () => { fixture.nativeElement.querySelector('.btn-primary').click(); fixture.detectChanges(); };

  beforeEach(() => {
    auth.login.calls.reset();
    TestBed.configureTestingModule({ imports: [SharedModule, RouterTestingModule], declarations: [AuthFrameComponent, LoginComponent], providers: [{ provide: AuthService, useValue: auth }] });
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  });

  it('asks for both fields before calling the API', () => {
    submit();
    expect(auth.login).not.toHaveBeenCalled();
    expect(text(fixture.nativeElement)).toContain('Email is required');
    expect(text(fixture.nativeElement)).toContain('Password is required');
  });

  it('opens the dashboard after signing in', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl');
    auth.login.and.returnValue(of(userWith('BUYER')));
    fixture.componentInstance.form.setValue({ email: 'a@x.test', password: 'secret123' });
    submit();
    expect(auth.login).toHaveBeenCalledOnceWith({ email: 'a@x.test', password: 'secret123' });
    expect(navigate).toHaveBeenCalledOnceWith('/buyer');
  });

  it('shows why sign-in failed and lets the user try again', () => {
    auth.login.and.returnValue(throwError(() => ({ status: 401, message: 'Email or password is incorrect' })));
    fixture.componentInstance.form.setValue({ email: 'a@x.test', password: 'wrong' });
    submit();
    expect(text(fixture.nativeElement.querySelector('[role=alert]'))).toBe('Email or password is incorrect');
    expect(fixture.nativeElement.querySelector('.btn-primary').disabled).toBeFalse();
  });
});
