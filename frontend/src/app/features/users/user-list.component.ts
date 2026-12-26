import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { switchMap } from 'rxjs';
import { RoleKey, User } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { UserService } from '../../core/services/user.service';
import { PagedList } from '../../shared/helpers/paged-list';

/** Serves "All users" and, through route data, the agent, buyer and seller directories. */
@Component({ selector: 'ep-user-list', templateUrl: './user-list.component.html' })
export class UserListComponent extends PagedList<User> {
  readonly role?: RoleKey = this.route.snapshot.data['role'];
  readonly title: string = this.route.snapshot.data['title'];
  /** null: closed; 'new': creating; otherwise the user being edited. */
  editing: User | 'new' | null = null;

  constructor(
    route: ActivatedRoute, router: Router, public auth: AuthService,
    private users: UserService, private dialog: DialogService, private toastr: ToastrService
  ) { super(route, router); }

  get noun(): string { return this.role ? this.role.toLowerCase() : 'user'; }
  get editedUser(): User | null { return this.editing === 'new' ? null : this.editing; }

  protected fetch(filters: Params) { return this.users.list({ ...filters, ...(this.role && { role: this.role }) }); }

  details(user: User): string {
    const p = user.profile;
    if (!p) return '—';
    const parts = user.role.key === 'AGENT' ? [p.city, `${p.experienceYears ?? 0} yrs`, `${p.commissionRate ?? 0}% commission`]
      : user.role.key === 'SELLER' ? [p.companyName, p.address] : [p.preferredCity];
    return parts.filter(Boolean).join(' · ') || '—';
  }

  saved(): void {
    this.editing = null;
    this.reload();
  }

  toggle(user: User): void {
    const off = user.isActive;
    const text = off
      ? `${user.name} will be signed out and can't log in.${user.role.key === 'AGENT' ? ' Their open leads go back to the unassigned list.' : ''}`
      : `${user.name} will be able to log in again.`;
    this.dialog.confirm(off ? 'Deactivate account?' : 'Reactivate account?', text, off ? 'Deactivate' : 'Reactivate', off)
      .pipe(switchMap(() => this.users.setStatus(user.id, !off)))
      .subscribe({ next: () => { this.toastr.success(off ? 'Account deactivated' : 'Account reactivated'); this.reload(); }, error: () => undefined });
  }
}
