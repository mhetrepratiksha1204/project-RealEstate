import { Injectable } from '@angular/core';
import { concatMap, from, last, Observable } from 'rxjs';
import { Category, Page, Property, Query } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PropertyService {
  constructor(private api: ApiService) {}

  list(query: Query): Observable<Page<Property>> { return this.api.page('properties', query); }
  get(id: string): Observable<Property> { return this.api.get(`properties/${id}`); }
  save(data: unknown, id?: string): Observable<Property> {
    return id ? this.api.patch(`properties/${id}`, data) : this.api.post('properties', data);
  }
  remove(id: string): Observable<void> { return this.api.delete(`properties/${id}`); }
  submit(id: string): Observable<Property> { return this.api.post(`properties/${id}/submit`); }
  review(id: string, decision: 'APPROVED' | 'REJECTED', reason?: string): Observable<Property> {
    return this.api.patch(`properties/${id}/review`, { decision, reason });
  }
  assignAgent(id: string, agent: string): Observable<Property> { return this.api.patch(`properties/${id}/agent`, { agent }); }

  /** One request per photo: hosts limit how large a single request can be. */
  uploadImages(id: string, files: File[]): Observable<Property> {
    return from(files).pipe(
      concatMap((file) => {
        const form = new FormData();
        form.append('images', file);
        return this.api.post<Property>(`properties/${id}/images`, form);
      }),
      last()
    );
  }
  removeImage(id: string, imageId: string): Observable<Property> { return this.api.delete(`properties/${id}/images/${imageId}`); }
  setCover(id: string, imageId: string): Observable<Property> { return this.api.patch(`properties/${id}/images/${imageId}/cover`); }

  categories(all = false): Observable<Category[]> { return this.api.get('categories', { all }); }
  saveCategory(data: Partial<Category>, id?: string): Observable<Category> {
    return id ? this.api.patch(`categories/${id}`, data) : this.api.post('categories', data);
  }
  removeCategory(id: string): Observable<void> { return this.api.delete(`categories/${id}`); }
}
