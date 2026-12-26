import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AppError, Category, ListingType, Valuation } from '../../core/models';
import { InsightService } from '../../core/services/insight.service';
import { PropertyService } from '../../core/services/property.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { notBlank } from '../../shared/validators';

@Component({ selector: 'ep-valuation', templateUrl: './valuation.component.html' })
export class ValuationComponent implements OnInit {
  categories: Category[] = [];
  result?: Valuation;
  listingType: ListingType = 'SALE';
  basis = '';
  working = false;
  readonly form = this.fb.group({
    listingType: this.fb.nonNullable.control<ListingType>('SALE'),
    category: this.fb.nonNullable.control('', Validators.required),
    city: this.fb.nonNullable.control('', [Validators.required, notBlank]),
    areaSqft: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    bedrooms: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(50)]),
  });

  constructor(private fb: FormBuilder, private insight: InsightService, private properties: PropertyService) {}

  get isResidential(): boolean { return this.categories.find((c) => c.id === this.form.controls.category.value)?.isResidential ?? true; }

  ngOnInit(): void { this.properties.categories().subscribe({ next: (list) => (this.categories = list), error: () => undefined }); }

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.working = true;
    const value = this.form.getRawValue();
    this.insight.valuation({ ...value, bedrooms: this.isResidential ? value.bedrooms : null }).subscribe({
      next: (result) => {
        this.result = result;
        this.listingType = value.listingType;
        const similar = `${result.count} similar listings`;
        this.basis = { CITY_AND_BEDROOMS: `${similar} in ${value.city} with ${value.bedrooms} bedrooms`, CITY: `${similar} in ${value.city}`, ALL_CITIES: `${similar} across all cities, as there are too few in ${value.city}`, NOT_ENOUGH_DATA: '' }[result.basis];
        this.working = false;
      },
      error: (err: AppError) => { this.working = false; applyServerErrors(this.form, err); },
    });
  }
}
