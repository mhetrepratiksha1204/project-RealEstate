import { Component } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { Property } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { PropertyService } from '../../core/services/property.service';
import { PagedList } from '../../shared/helpers/paged-list';

@Component({ selector: 'ep-property-list', templateUrl: './property-list.component.html' })
export class PropertyListComponent extends PagedList<Property> {
  readonly title: string = this.route.snapshot.data['title'];
  /** Admins review listings; they don't own any. */
  readonly canAdd = this.auth.can('properties:write') && this.auth.role !== 'ADMIN';

  constructor(route: ActivatedRoute, router: Router, public auth: AuthService, private properties: PropertyService) { super(route, router); }

  protected fetch(filters: Params) { return this.properties.list(filters); }
}
