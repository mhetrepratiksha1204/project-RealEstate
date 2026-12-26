import { Injectable } from '@angular/core';
import { BehaviorSubject, map, Observable, tap } from 'rxjs';
import { MAX_COMPARE } from '../constants';
import { FilterOptions, Page, Property, PropertyDetail, Query } from '../models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

const COMPARE_KEY = 'estatepro.compare';

/** Marketplace reads plus the buyer's shared wishlist and comparison selections. */
@Injectable({ providedIn: 'root' })
export class MarketplaceService {
  private readonly saved = new BehaviorSubject<ReadonlySet<string>>(new Set());
  private readonly compared = new BehaviorSubject<string[]>(this.readCompare());
  readonly saved$ = this.saved.asObservable();
  readonly compared$ = this.compared.asObservable();

  constructor(private api: ApiService, auth: AuthService) {
    auth.user$.subscribe((user) => {
      this.saved.next(new Set());
      if (user?.role.permissions.includes('wishlist:use')) {
        this.wishlist().subscribe({ error: () => undefined });
      } else if (!user && !auth.token) {
        this.setCompare([]);
      }
    });
  }

  search(query: Query): Observable<Page<Property>> { return this.api.page('marketplace', query); }
  filters(): Observable<FilterOptions> { return this.api.get('marketplace/filters'); }
  detail(id: string): Observable<PropertyDetail> { return this.api.get(`marketplace/${id}`); }
  compareProperties(ids: string[]): Observable<Property[]> { return this.api.get('marketplace/compare', { ids: ids.join(',') }); }

  wishlist(): Observable<Property[]> {
    return this.api.get<Property[]>('wishlist').pipe(tap((list) => this.saved.next(new Set(list.map((p) => p.id)))));
  }

  /** Emits true when the property is now saved. */
  toggleSaved(id: string): Observable<boolean> {
    const isSaved = this.saved.value.has(id);
    const request = isSaved ? this.api.delete(`wishlist/${id}`) : this.api.post(`wishlist/${id}`);
    return request.pipe(
      map(() => {
        const next = new Set(this.saved.value);
        if (isSaved) next.delete(id); else next.add(id);
        this.saved.next(next);
        return !isSaved;
      })
    );
  }

  /** Returns false when the comparison is already full. */
  toggleCompare(id: string): boolean {
    const ids = this.compared.value;
    if (ids.includes(id)) this.setCompare(ids.filter((x) => x !== id));
    else if (ids.length >= MAX_COMPARE) return false;
    else this.setCompare([...ids, id]);
    return true;
  }

  setCompare(ids: string[]): void {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(ids));
    this.compared.next(ids);
  }

  private readCompare(): string[] {
    try {
      const value = JSON.parse(localStorage.getItem(COMPARE_KEY) ?? '[]');
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }
}
