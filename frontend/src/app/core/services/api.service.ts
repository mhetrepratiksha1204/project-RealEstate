import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Page, Query } from '../models';

/** Thin wrapper that unwraps `{ success, data, meta }` so callers work with plain types. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = `${environment.apiBase}/api/`;

  constructor(private http: HttpClient) {}

  get<T>(url: string, query?: Query): Observable<T> {
    return this.http.get<ApiResponse<T>>(this.base + url, { params: this.params(query) }).pipe(map((r) => r.data));
  }

  page<T>(url: string, query?: Query): Observable<Page<T>> {
    return this.http.get<ApiResponse<T[]>>(this.base + url, { params: this.params(query) }).pipe(
      map((r) => ({ items: r.data, meta: r.meta ?? { page: 1, limit: r.data.length, total: r.data.length, pages: 1 } }))
    );
  }

  file(url: string): Observable<Blob> { return this.http.get(this.base + url, { responseType: 'blob' }); }

  post<T>(url: string, body: unknown = {}): Observable<T> {
    return this.http.post<ApiResponse<T>>(this.base + url, body).pipe(map((r) => r.data));
  }

  patch<T>(url: string, body: unknown = {}): Observable<T> {
    return this.http.patch<ApiResponse<T>>(this.base + url, body).pipe(map((r) => r.data));
  }

  delete<T>(url: string): Observable<T> {
    return this.http.delete<ApiResponse<T>>(this.base + url).pipe(map((r) => r.data));
  }

  private params(query: Query = {}): HttpParams {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, value);
    });
    return params;
  }
}
