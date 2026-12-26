import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page, Query, Role, User } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  constructor(private api: ApiService) {}

  list(query: Query): Observable<Page<User>> { return this.api.page('users', query); }
  save(data: unknown, id?: string): Observable<User> { return id ? this.api.patch(`users/${id}`, data) : this.api.post('users', data); }
  setStatus(id: string, isActive: boolean): Observable<User> { return this.api.patch(`users/${id}/status`, { isActive }); }

  /** Active agents as `{ id: label }`, ready for the picker dialog. */
  agentOptions(): Observable<Record<string, string>> {
    return this.list({ role: 'AGENT', status: 'active', limit: 100 }).pipe(
      map(({ items }) => Object.fromEntries(items.map((a) => [a.id, a.profile?.city ? `${a.name} (${a.profile.city})` : a.name])))
    );
  }

  roles(): Observable<{ roles: Role[]; permissions: string[] }> { return this.api.get('roles'); }
  setPermissions(id: string, permissions: string[]): Observable<Role> { return this.api.patch(`roles/${id}`, { permissions }); }
}
