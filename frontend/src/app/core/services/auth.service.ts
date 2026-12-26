import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, finalize, map, Observable, of, tap } from 'rxjs';
import { ROLE_HOME } from '../constants';
import { Profile, RoleKey, Session, User } from '../models';
import { ApiService } from './api.service';

const TOKEN_KEY = 'estatepro.token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userSubject = new BehaviorSubject<User | null>(null);
  readonly user$ = this.userSubject.asObservable();

  constructor(private api: ApiService, private router: Router) {}

  get token(): string | null { return localStorage.getItem(TOKEN_KEY); }
  get user(): User | null { return this.userSubject.value; }
  get role(): RoleKey | undefined { return this.user?.role.key; }
  /** Root path of the signed-in user's area, e.g. `/agent`. */
  get home(): string { return this.role ? ROLE_HOME[this.role] : '/auth/login'; }

  can(permission: string): boolean { return !!this.user?.role.permissions.includes(permission); }

  login(credentials: { email: string; password: string }): Observable<User> {
    return this.api.post<Session>('auth/login', credentials).pipe(map((s) => this.start(s)));
  }

  register(data: { name: string; email: string; phone: string; password: string; role: string }): Observable<User> {
    return this.api.post<Session>('auth/register', data).pipe(map((s) => this.start(s)));
  }

  /** Restores the user from a stored token after a page reload. */
  restore(): Observable<User | null> {
    if (this.user || !this.token) return of(this.user);
    return this.api.get<User>('auth/me').pipe(tap((u) => this.userSubject.next(u)), catchError(() => of(null)));
  }

  updateProfile(data: { name: string; phone: string; profile: Profile }): Observable<User> {
    return this.api.patch<User>('auth/me', data).pipe(tap((u) => this.userSubject.next(u)));
  }

  changePassword(data: { currentPassword: string; newPassword: string }): Observable<void> {
    return this.api.patch<{ token: string }>('auth/password', data).pipe(map((r) => localStorage.setItem(TOKEN_KEY, r.token)));
  }

  logout(): void {
    this.api.post('auth/logout').pipe(catchError(() => of(null)), finalize(() => this.end())).subscribe();
  }

  /** Clears the local session and returns to the login page. */
  end(returnUrl?: string): void {
    localStorage.removeItem(TOKEN_KEY);
    this.userSubject.next(null);
    this.router.navigate(['/auth/login'], { queryParams: returnUrl ? { returnUrl } : {} });
  }

  private start(session: Session): User {
    localStorage.setItem(TOKEN_KEY, session.token);
    this.userSubject.next(session.user);
    return session.user;
  }
}
