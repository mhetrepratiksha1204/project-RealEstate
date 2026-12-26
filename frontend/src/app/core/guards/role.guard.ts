import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { map, Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Sends users who open another role's area back to their own. Guards run in parallel, so it restores too. */
@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> {
    return this.auth.restore().pipe(map((user) => !user || user.role.key === route.data['role'] || this.router.parseUrl(this.auth.home)));
  }
}
