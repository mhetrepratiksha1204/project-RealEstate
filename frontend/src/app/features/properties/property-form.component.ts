import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { forkJoin, of, Subject, takeUntil } from 'rxjs';
import { AMENITIES, FURNISHING } from '../../core/constants';
import { AppError, Category, Highlight, ListingType, Property } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { PropertyService } from '../../core/services/property.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { notBlank } from '../../shared/validators';

const MAX_HIGHLIGHTS = 10;

@Component({ selector: 'ep-property-form', templateUrl: './property-form.component.html' })
export class PropertyFormComponent implements OnInit, OnDestroy {
  readonly id: string | null = this.route.snapshot.paramMap.get('id');
  readonly furnishing = FURNISHING;
  readonly maxHighlights = MAX_HIGHLIGHTS;
  categories: Category[] = [];
  amenities = [...AMENITIES];
  selected = new Set<string>();
  property?: Property;
  loading = true;
  saving = false;
  error = '';
  private readonly destroy$ = new Subject<void>();

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(120), notBlank]],
    description: ['', [Validators.required, Validators.minLength(30), Validators.maxLength(3000), notBlank]],
    category: ['', Validators.required],
    listingType: ['SALE' as ListingType],
    price: [null as number | null, [Validators.required, Validators.min(1)]],
    areaSqft: [null as number | null, [Validators.required, Validators.min(1)]],
    bedrooms: [1, [Validators.required, Validators.min(0), Validators.max(50)]],
    bathrooms: [1, [Validators.required, Validators.min(0), Validators.max(50)]],
    furnishing: ['UNFURNISHED'],
    address: this.fb.nonNullable.group({
      line: ['', [Validators.required, notBlank]],
      locality: ['', [Validators.required, notBlank]],
      city: ['', [Validators.required, notBlank]],
      state: ['', [Validators.required, notBlank]],
      pincode: ['', [Validators.required, Validators.pattern(/^[1-9][0-9]{5}$/)]],
    }),
    highlights: this.fb.array([] as ReturnType<PropertyFormComponent['highlight']>[]),
  });

  constructor(
    private fb: FormBuilder, private route: ActivatedRoute, private router: Router,
    public auth: AuthService, private properties: PropertyService, private toastr: ToastrService
  ) {}

  get isRent(): boolean { return this.form.controls.listingType.value === 'RENT'; }
  get isResidential(): boolean { return this.form.controls.bedrooms.enabled; }
  get backLink(): string { return `${this.auth.home}/properties${this.id ? '/' + this.id : ''}`; }

  ngOnInit(): void {
    this.form.controls.category.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((id) => this.applyCategory(id));
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    forkJoin([this.properties.categories(), this.id ? this.properties.get(this.id) : of(undefined)]).subscribe({
      next: ([categories, property]) => {
        this.categories = categories;
        this.property = property;
        if (property) this.fill(property);
        this.loading = false;
      },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  addHighlight(value?: Highlight): void { this.form.controls.highlights.push(this.highlight(value)); }
  removeHighlight(index: number): void { this.form.controls.highlights.removeAt(index); }
  toggleAmenity(name: string): void { if (!this.selected.delete(name)) this.selected.add(name); }

  submit(): void {
    if (!readyToSubmit(this.form)) {
      this.toastr.error('Check the highlighted fields');
      return;
    }
    this.saving = true;
    // Disabled bedroom and bathroom fields are sent as 0 for plots and offices.
    const body = { bedrooms: 0, bathrooms: 0, ...this.form.value, amenities: [...this.selected] };
    this.properties.save(body, this.id ?? undefined).subscribe({
      next: (saved) => {
        const sentBack = this.property?.approvalStatus === 'APPROVED' && saved.approvalStatus === 'PENDING';
        this.toastr.success(sentBack ? 'Saved. The listing is hidden until it is approved again' : this.id ? 'Changes saved' : 'Draft saved. Add photos next');
        this.router.navigate([this.auth.home, 'properties', saved.id]);
      },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }

  private highlight(value: Highlight = { label: '', value: '' }) {
    return this.fb.nonNullable.group({
      label: [value.label, [Validators.required, Validators.maxLength(40), notBlank]],
      value: [value.value, [Validators.required, Validators.maxLength(80), notBlank]],
    });
  }

  private applyCategory(id: string): void {
    const residential = this.categories.find((c) => c.id === id)?.isResidential ?? true;
    [this.form.controls.bedrooms, this.form.controls.bathrooms].forEach((c) => (residential ? c.enable() : c.disable()));
  }

  private fill(property: Property): void {
    // Keep a since-deactivated category selectable on listings that already use it.
    if (!this.categories.some((c) => c.id === property.category.id)) this.categories.push(property.category);
    this.form.patchValue({ ...property, category: property.category.id, highlights: [] });
    property.highlights.forEach((h) => this.addHighlight(h));
    this.selected = new Set(property.amenities);
    this.amenities = [...new Set([...AMENITIES, ...property.amenities])];
  }
}
