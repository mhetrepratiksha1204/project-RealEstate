import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { switchMap } from 'rxjs';
import { AppError, Category } from '../../core/models';
import { DialogService } from '../../core/services/dialog.service';
import { PropertyService } from '../../core/services/property.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { notBlank } from '../../shared/validators';

@Component({ selector: 'ep-categories', templateUrl: './categories.component.html' })
export class CategoriesComponent implements OnInit {
  items: Category[] = [];
  loading = true;
  saving = false;
  error = '';
  editing: Category | 'new' | null = null;
  readonly icons = ['fa-building', 'fa-house', 'fa-house-chimney', 'fa-briefcase', 'fa-store', 'fa-warehouse', 'fa-map', 'fa-hotel'];
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(40), notBlank]],
    description: ['', Validators.maxLength(200)],
    icon: ['fa-building'],
    isResidential: [true],
    isActive: [true],
  });

  constructor(private fb: FormBuilder, private properties: PropertyService, private dialog: DialogService, private toastr: ToastrService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.properties.categories(true).subscribe({
      next: (items) => { this.items = items; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  edit(item: Category | 'new'): void {
    this.form.reset(item === 'new' ? undefined : item);
    this.editing = item;
  }

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    const id = this.editing && this.editing !== 'new' ? this.editing.id : undefined;
    this.properties.saveCategory(this.form.getRawValue(), id).subscribe({
      next: () => { this.saving = false; this.editing = null; this.toastr.success('Category saved'); this.load(); },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }

  remove(item: Category): void {
    this.dialog.confirm(`Delete ${item.name}?`, 'This cannot be undone.', 'Delete', true)
      .pipe(switchMap(() => this.properties.removeCategory(item.id)))
      .subscribe({ next: () => { this.toastr.success('Category deleted'); this.load(); }, error: () => undefined });
  }
}
