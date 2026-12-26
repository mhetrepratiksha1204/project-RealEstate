import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { switchMap } from 'rxjs';
import { DOCUMENT_TYPES } from '../../core/constants';
import { AppDocument, AppError, DocumentTargets } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { DocumentService } from '../../core/services/document.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { PagedList } from '../../shared/helpers/paged-list';
import { notBlank } from '../../shared/validators';

const MAX_BYTES = 10 * 1024 * 1024;

@Component({ selector: 'ep-document-list', templateUrl: './document-list.component.html' })
export class DocumentListComponent extends PagedList<AppDocument> {
  readonly types = DOCUMENT_TYPES;
  targets: DocumentTargets = { rentals: [], properties: [] };
  uploading = false;
  saving = false;
  file: File | null = null;
  fileError = '';
  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100), notBlank]],
    type: ['AGREEMENT'],
    target: [''], // "rental:<id>" or "property:<id>"
    shared: [false],
  });

  constructor(
    route: ActivatedRoute, router: Router, public auth: AuthService, private fb: FormBuilder,
    private documents: DocumentService, private dialog: DialogService, private toastr: ToastrService
  ) { super(route, router); }

  protected fetch(filters: Params) { return this.documents.list(filters); }
  canDelete(item: AppDocument): boolean { return this.auth.role === 'ADMIN' || item.uploadedBy.id === this.auth.user?.id; }
  size(bytes: number): string { return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`; }

  open(): void {
    this.form.reset();
    this.file = null;
    this.fileError = '';
    this.uploading = true;
    this.documents.targets().subscribe({ next: (t) => (this.targets = t), error: () => undefined });
  }

  choose(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.fileError = this.file && this.file.size > MAX_BYTES ? 'The file must be 10 MB or smaller' : '';
    if (this.file && !this.form.controls.title.value) this.form.controls.title.setValue(this.file.name.replace(/\.[^.]+$/, '').slice(0, 100));
  }

  submit(): void {
    if (!this.file) this.fileError = 'Choose a file';
    if (!readyToSubmit(this.form) || !this.file || this.fileError) return;
    const { title, type, target, shared } = this.form.getRawValue();
    const [kind, id] = target.split(':');
    this.saving = true;
    this.documents.upload(this.file, { title, type, ...(id && { [kind]: id, shared: String(shared) }) }).subscribe({
      next: () => { this.saving = this.uploading = false; this.toastr.success('Document uploaded'); this.reload(); },
      error: (err: AppError) => { this.saving = false; applyServerErrors(this.form, err); },
    });
  }

  download(item: AppDocument): void {
    this.documents.download(item).subscribe({ error: () => this.toastr.error("The file didn't download. Try again") });
  }

  remove(item: AppDocument): void {
    this.dialog.confirm('Delete this document?', `${item.title} is removed for everyone. This cannot be undone.`, 'Delete', true).pipe(switchMap(() => this.documents.remove(item.id)))
      .subscribe({ next: () => { this.toastr.success('Document deleted'); this.reload(); }, error: () => undefined });
  }
}
