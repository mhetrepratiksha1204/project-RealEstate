import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Booking, FollowUp, Lead, LeadDetail, LeadStage, Page, PipelineColumn, Query, SiteVisit } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CrmService {
  constructor(private api: ApiService) {}

  leads(query: Query): Observable<Page<Lead>> { return this.api.page('leads', query); }
  lead(id: string): Observable<LeadDetail> { return this.api.get(`leads/${id}`); }
  pipeline(): Observable<PipelineColumn[]> { return this.api.get('leads/pipeline'); }
  enquire(data: { property: string; message: string; phone: string }): Observable<Lead> { return this.api.post('leads', data); }
  setStage(id: string, stage: LeadStage, lostReason?: string): Observable<Lead> { return this.api.patch(`leads/${id}/stage`, { stage, lostReason }); }
  assign(id: string, agent: string): Observable<Lead> { return this.api.patch(`leads/${id}/assign`, { agent }); }

  followUps(query: Query): Observable<Page<FollowUp<Lead>>> { return this.api.page('follow-ups', query); }
  addFollowUp(data: { lead: string; type: string; notes: string; dueAt?: string }): Observable<FollowUp> { return this.api.post('follow-ups', data); }
  completeFollowUp(id: string): Observable<FollowUp> { return this.api.patch(`follow-ups/${id}/complete`); }

  visits(query: Query): Observable<Page<SiteVisit>> { return this.api.page('site-visits', query); }
  requestVisit(data: { property: string; scheduledAt: string; buyerNote: string }): Observable<SiteVisit> { return this.api.post('site-visits', data); }
  setVisitStatus(id: string, status: string, extra: { scheduledAt?: string } = {}): Observable<SiteVisit> {
    return this.api.patch(`site-visits/${id}/status`, { status, ...extra });
  }

  bookings(query: Query): Observable<Page<Booking>> { return this.api.page('bookings', query); }
  requestBooking(data: { property: string; offerAmount: number; moveInDate?: string; note: string }): Observable<Booking> { return this.api.post('bookings', data); }
  reviewBooking(id: string, decision: 'APPROVED' | 'REJECTED', extra: { reason?: string; bookingAmount?: number }): Observable<Booking> {
    return this.api.patch(`bookings/${id}/review`, { decision, ...extra });
  }
  confirmBooking(id: string): Observable<Booking> { return this.api.patch(`bookings/${id}/confirm`); }
  cancelBooking(id: string): Observable<Booking> { return this.api.patch(`bookings/${id}/cancel`); }
}
