import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page, Property, Query, Report, Review, Valuation } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class InsightService {
  constructor(private api: ApiService) {}

  reviews(query: Query): Observable<Page<Review>> { return this.api.page('reviews', query); }
  reviewable(): Observable<Property[]> { return this.api.get('reviews/eligible'); }
  addReview(data: unknown): Observable<Review> { return this.api.post('reviews', data); }
  hideReview(id: string, hidden: boolean): Observable<Review> { return this.api.patch(`reviews/${id}`, { hidden }); }
  report(query: Query): Observable<Report> { return this.api.get('reports', query); }
  valuation(data: unknown): Observable<Valuation> { return this.api.post('valuation', data); }
}
