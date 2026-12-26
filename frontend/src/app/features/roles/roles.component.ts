import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { AppError, Role } from '../../core/models';
import { UserService } from '../../core/services/user.service';

@Component({ selector: 'ep-roles', templateUrl: './roles.component.html' })
export class RolesComponent implements OnInit {
  roles: Role[] = [];
  permissions: string[] = [];
  granted: Record<string, Set<string>> = {};
  loading = true;
  saving = false;
  error = '';

  constructor(private users: UserService, private toastr: ToastrService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.users.roles().subscribe({
      next: ({ roles, permissions }) => {
        this.roles = roles;
        this.permissions = permissions;
        roles.forEach((r) => (this.granted[r.id] = new Set(r.permissions)));
        this.loading = false;
      },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  /** "properties:review" -> "Properties: review" */
  name(permission: string): string {
    const [area, action] = permission.split(':');
    return `${area.charAt(0).toUpperCase()}${area.slice(1)}: ${action}`;
  }

  /** An admin without these could lock everyone out, so the API refuses it too. */
  locked(role: Role, permission: string): boolean {
    return role.key === 'ADMIN' && ['roles:manage', 'users:manage'].includes(permission);
  }

  toggle(role: Role, permission: string): void {
    const set = this.granted[role.id];
    if (!set.delete(permission)) set.add(permission);
  }

  changed(role: Role): boolean {
    const set = this.granted[role.id];
    return set.size !== role.permissions.length || role.permissions.some((p) => !set.has(p));
  }

  save(role: Role): void {
    this.saving = true;
    this.users.setPermissions(role.id, [...this.granted[role.id]]).subscribe({
      next: (updated) => {
        role.permissions = updated.permissions;
        this.saving = false;
        this.toastr.success(`${role.name} permissions saved`);
      },
      error: () => (this.saving = false),
    });
  }
}
