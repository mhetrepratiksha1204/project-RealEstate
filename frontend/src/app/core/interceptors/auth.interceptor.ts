import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { catchError, Observable, throwError } from 'rxjs';
import { AppError } from '../models';
import { AuthService } from '../services/auth.service';

/**
 * Adds the bearer token and turns every failure into an `AppError`.
 * Failed changes show a toast here; failed reads are left to the page's error state.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService, private toastr: ToastrService, private router: Router) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.auth.token;
    const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
    const isCredentialForm = /auth\/(login|register)$/.test(req.url);

    return next.handle(request).pipe(
      catchError((res: HttpErrorResponse) => {
        const error: AppError = {
          status: res.status,
          message: res.status === 0 ? "Can't reach the server. Check your connection and try again" : res.error?.message ?? 'Something went wrong',
          errors: res.error?.errors,
        };
        if (res.status === 401 && !isCredentialForm) {
          // Several requests can fail together; only the first one ends the session.
          if (this.auth.token === token && !req.url.endsWith('auth/logout')) {
            this.auth.end(this.router.url.startsWith('/auth') ? undefined : this.router.url);
            this.toastr.info(error.message);
          }
        } else if (req.method !== 'GET' && !isCredentialForm) {
          this.toastr.error(error.message);
        }
        return throwError(() => error);
      })
    );
  }
}
