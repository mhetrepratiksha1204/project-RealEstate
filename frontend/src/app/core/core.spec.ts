import { HttpClient, HTTP_INTERCEPTORS } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { ToastrService } from 'ngx-toastr';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { userWith } from '../../testing';
import { AuthGuard } from './guards/auth.guard';
import { GuestGuard } from './guards/guest.guard';
import { RoleGuard } from './guards/role.guard';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { AppError, User } from './models';
import { ApiService } from './services/api.service';
import { AuthService } from './services/auth.service';
import { AppErrorHandler } from './services/error-handler.service';

@Component({ template: '' })
class BlankComponent {}

const url = (path: string) => `${environment.apiBase}/api/${path}`;

describe('session, API access and guards', () => {
  let http: HttpTestingController;
  let auth: AuthService;
  let api: ApiService;
  let router: Router;
  const toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['error', 'info']);

  beforeEach(() => {
    localStorage.removeItem('estatepro.token');
    toastr.error.calls.reset();
    toastr.info.calls.reset();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule.withRoutes([{ path: 'auth/login', component: BlankComponent }])], declarations: [BlankComponent],
      providers: [{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }, { provide: ToastrService, useValue: toastr }],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    api = TestBed.inject(ApiService);
    router = TestBed.inject(Router);
  });
  afterEach(() => { http.verify(); localStorage.removeItem('estatepro.token'); });

  const signIn = (user: User) => {
    auth.login({ email: 'a', password: 'b' }).subscribe();
    http.expectOne(url('auth/login')).flush({ success: true, data: { token: 't1', user } });
  };
  const failure = (request: Observable<unknown>): Promise<AppError> => firstValueFrom(request).then(() => { throw new Error('should fail'); }, (e: AppError) => e);

  it('unwraps responses and leaves empty filters out of the address', () => {
    let items: number[] = [];
    api.page<number>('leads', { q: '', stage: 'NEW', page: undefined }).subscribe((p) => (items = p.items));
    http.expectOne(url('leads?stage=NEW')).flush({ success: true, data: [1, 2] });
    expect(items).toEqual([1, 2]);
  });

  it('keeps the session, sends the token and knows permissions', () => {
    signIn(userWith('AGENT', ['leads:manage']));
    expect([auth.home, auth.can('leads:manage'), auth.can('users:manage')]).toEqual(['/agent', true, false]);
    api.get('leads').subscribe();
    const call = http.expectOne(url('leads'));
    expect(call.request.headers.get('Authorization')).toBe('Bearer t1');
    call.flush({ data: [] });
  });

  it('shows failed changes in a message, but leaves failed reads to the page', async () => {
    const read = failure(api.get('leads'));
    http.expectOne(url('leads')).flush({ message: 'Nope' }, { status: 403, statusText: 'x' });
    expect((await read).message).toBe('Nope');
    expect(toastr.error).not.toHaveBeenCalled();
    const write = failure(api.post('leads'));
    http.expectOne(url('leads')).error(new ProgressEvent('error'));
    expect((await write).message).toContain("Can't reach the server");
    expect(toastr.error).toHaveBeenCalledTimes(1);
  });

  it('leaves a wrong password to the sign-in form', async () => {
    const error = failure(auth.login({ email: 'a', password: 'b' }));
    http.expectOne(url('auth/login')).flush({ message: 'Email or password is incorrect' }, { status: 401, statusText: 'x' });
    expect((await error).message).toBe('Email or password is incorrect');
    expect(toastr.info).not.toHaveBeenCalled();
  });

  it('ends an expired session once, however many requests fail', () => {
    signIn(userWith('BUYER'));
    const navigate = spyOn(router, 'navigate').and.resolveTo(true);
    [1, 2].forEach(() => TestBed.inject(HttpClient).get('/x').subscribe({ error: () => undefined }));
    http.match('/x').forEach((r) => r.flush({ message: 'Expired' }, { status: 401, statusText: 'x' }));
    expect([auth.token, auth.user]).toEqual([null, null]);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(toastr.info).toHaveBeenCalledTimes(1);
  });

  it('signs out locally even when the server cannot be reached', () => {
    signIn(userWith('BUYER'));
    spyOn(router, 'navigate').and.resolveTo(true);
    auth.logout();
    http.expectOne(url('auth/logout')).error(new ProgressEvent('error'));
    expect(auth.token).toBeNull();
  });

  describe('guards', () => {
    const go = (value: boolean | UrlTree) => (value instanceof UrlTree ? router.serializeUrl(value) : value);
    const guard = async (type: 'auth' | 'guest' | 'role', data = {}) => {
      const route = { data } as ActivatedRouteSnapshot;
      const result = type === 'auth' ? TestBed.inject(AuthGuard).canActivate(route, { url: '/buyer/bookings' } as RouterStateSnapshot)
        : type === 'guest' ? TestBed.inject(GuestGuard).canActivate() : TestBed.inject(RoleGuard).canActivate(route);
      return go(await firstValueFrom(result));
    };

    it('sends visitors to sign in and remembers where they were going', async () => {
      expect(await guard('auth')).toBe('/auth/login?returnUrl=%2Fbuyer%2Fbookings');
      expect(await guard('guest')).toBeTrue();
    });

    it('keeps each role in its own area', async () => {
      signIn(userWith('SELLER'));
      expect(await guard('auth')).toBeTrue();
      expect(await guard('role', { role: 'SELLER' })).toBeTrue();
      expect(await guard('role', { role: 'ADMIN' })).toBe('/seller');
      expect(await guard('guest')).toBe('/seller');
    });

    it('restores the session after a reload', async () => {
      localStorage.setItem('estatepro.token', 'saved');
      const result = guard('auth');
      http.expectOne(url('auth/me')).flush({ data: userWith('BUYER') });
      expect(await result).toBeTrue();
      expect(auth.role).toBe('BUYER');
    });
  });
});

describe('AppErrorHandler', () => {
  class TestHandler extends AppErrorHandler { reloads = 0; protected override reload(): void { this.reloads += 1; } }

  it('reloads once after a new release, and never in a loop', () => {
    sessionStorage.clear();
    const log = spyOn(console, 'error');
    const handler = new TestHandler();
    handler.handleError(new Error('Loading chunk 42 failed.'));
    handler.handleError(new Error('Loading chunk 42 failed.'));
    expect(handler.reloads).toBe(1);
    expect(log).toHaveBeenCalledTimes(1);
    handler.handleError(new Error('Other'));
    expect(handler.reloads).toBe(1);
    sessionStorage.clear();
  });
});
