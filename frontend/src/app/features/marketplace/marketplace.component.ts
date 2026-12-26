import { Component, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { debounceTime, takeUntil } from 'rxjs';
import { FURNISHING } from '../../core/constants';
import { FilterOptions, Property } from '../../core/models';
import { MarketplaceService } from '../../core/services/marketplace.service';
import { PagedList } from '../../shared/helpers/paged-list';
import { validRange } from '../../shared/validators';

const EMPTY = { q: '', city: '', category: '', listingType: '', availability: '', furnishing: '', bedrooms: '', minPrice: '', maxPrice: '', amenities: '' };

@Component({ selector: 'ep-marketplace', templateUrl: './marketplace.component.html' })
export class MarketplaceComponent extends PagedList<Property> implements OnInit {
  options: FilterOptions = { cities: [], amenities: [], categories: [] };
  showFilters = false;
  readonly furnishing = FURNISHING;
  readonly compared$ = this.marketplace.compared$;
  readonly form = this.fb.nonNullable.group(EMPTY, { validators: validRange('minPrice', 'maxPrice') });

  constructor(route: ActivatedRoute, router: Router, private fb: FormBuilder, private marketplace: MarketplaceService) { super(route, router); }

  get activeCount(): number { return Object.keys(EMPTY).filter((k) => this.filters[k]).length; }

  protected fetch(filters: Params) { return this.marketplace.search(filters); }

  override ngOnInit(): void {
    super.ngOnInit();
    this.marketplace.filters().pipe(takeUntil(this.destroy$)).subscribe({ next: (o) => (this.options = o), error: () => undefined });
    // The URL is the source of truth: it fills the form, and the form updates the URL.
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const known = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, params[k] ?? '']));
      this.form.patchValue(known, { emitEvent: false });
    });
    this.form.valueChanges.pipe(debounceTime(350), takeUntil(this.destroy$)).subscribe(() => {
      if (!this.form.valid) return;
      const value: Params = this.form.getRawValue();
      if (Object.keys(EMPTY).some((k) => String(value[k] ?? '') !== (this.filters[k] ?? ''))) this.setFilter(value);
    });
  }

  hasAmenity(name: string): boolean { return this.form.controls.amenities.value.split(',').includes(name); }

  toggleAmenity(name: string): void {
    const list = this.form.controls.amenities.value.split(',').filter(Boolean);
    this.form.controls.amenities.setValue((list.includes(name) ? list.filter((a) => a !== name) : [...list, name]).join(','));
  }

  clear(): void { this.form.reset(); }
  clearCompare(): void { this.marketplace.setCompare([]); }
}
