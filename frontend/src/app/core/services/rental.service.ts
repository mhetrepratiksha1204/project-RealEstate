import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Booking, MaintenanceRequest, Page, Query, Rental, RentalDetail, RentalSummary, Tenant } from '../models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class RentalService {
  constructor(private api: ApiService) {}

  list(query: Query): Observable<Page<Rental>> { return this.api.page('rentals', query); }
  summary(): Observable<RentalSummary> { return this.api.get('rentals/summary'); }
  awaitingAgreement(): Observable<Booking[]> { return this.api.get('rentals/awaiting-agreement'); }
  get(id: string): Observable<RentalDetail> { return this.api.get(`rentals/${id}`); }
  create(data: unknown): Observable<Rental> { return this.api.post('rentals', data); }
  renew(id: string, data: { months: number; monthlyRent: number }): Observable<Rental> { return this.api.patch(`rentals/${id}/renew`, data); }
  end(id: string, reason: string): Observable<Rental> { return this.api.patch(`rentals/${id}/end`, { reason }); }

  tenants(query: Query): Observable<Page<Tenant>> { return this.api.page('tenants', query); }
  updateTenant(id: string, data: unknown): Observable<Tenant> { return this.api.patch(`tenants/${id}`, data); }

  maintenance(query: Query): Observable<Page<MaintenanceRequest>> { return this.api.page('maintenance', query); }
  requestMaintenance(data: unknown): Observable<MaintenanceRequest> { return this.api.post('maintenance', data); }
  updateMaintenance(id: string, status: string, note = ''): Observable<MaintenanceRequest> { return this.api.patch(`maintenance/${id}`, { status, note }); }
}
