import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { catchError, EMPTY, finalize, Observable, Subject, switchMap, takeUntil } from 'rxjs';
import { AppError, Property, PropertyImage } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { PropertyService } from '../../core/services/property.service';
import { UserService } from '../../core/services/user.service';

const MAX_BYTES = 4 * 1024 * 1024;

/** Management view for admins, agents and sellers. Buyers use the marketplace page. */
@Component({ selector: 'ep-property-detail', templateUrl: './property-detail.component.html' })
export class PropertyDetailComponent implements OnInit, OnDestroy {
  property?: Property;
  loading = true;
  busy = false;
  error = '';
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;
  private id = '';
  private readonly destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService, private route: ActivatedRoute, private router: Router, private properties: PropertyService,
    private users: UserService, private dialog: DialogService, private toastr: ToastrService
  ) {}

  get canWrite(): boolean { return this.auth.can('properties:write'); }
  get canSubmit(): boolean { return this.canWrite && this.auth.role !== 'ADMIN' && ['DRAFT', 'REJECTED'].includes(this.property?.approvalStatus ?? ''); }

  ngOnInit(): void {
    // Notifications can move between two properties without recreating this page.
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.id = params.get('id') ?? '';
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.properties.get(this.id).subscribe({
      next: (property) => { this.property = property; this.loading = false; },
      error: (err: AppError) => { this.error = err.message; this.loading = false; },
    });
  }

  upload(event: Event): void {
    const files = Array.from((event.target as HTMLInputElement).files ?? []);
    if (this.fileInput) this.fileInput.nativeElement.value = '';
    if (!files.length) return;
    if (files.some((f) => f.size > MAX_BYTES)) {
      this.toastr.error('Each photo must be 4 MB or smaller');
      return;
    }
    this.run(this.properties.uploadImages(this.id, files), files.length === 1 ? 'Photo added' : `${files.length} photos added`);
  }

  removeImage(image: PropertyImage): void {
    this.run(this.dialog.confirm('Delete this photo?', 'This cannot be undone.', 'Delete', true).pipe(switchMap(() => this.properties.removeImage(this.id, image.id))), 'Photo deleted');
  }

  setCover(image: PropertyImage): void { this.run(this.properties.setCover(this.id, image.id), 'Cover photo changed'); }
  submit(): void { this.run(this.properties.submit(this.id), 'Submitted for approval'); }
  approve(): void {
    this.run(this.dialog.confirm('Approve this listing?', 'Buyers will see it straight away.', 'Approve').pipe(switchMap(() => this.properties.review(this.id, 'APPROVED'))), 'Listing approved');
  }
  reject(): void {
    this.run(this.dialog.reason('Reject this listing', 'The owner sees this reason and can fix and resubmit.', 'Reject').pipe(switchMap((reason) => this.properties.review(this.id, 'REJECTED', reason))), 'Listing rejected');
  }
  assign(): void {
    this.run(
      this.users.agentOptions().pipe(switchMap((agents) => this.dialog.select('Assign an agent', agents, 'Assign')), switchMap((agent) => this.properties.assignAgent(this.id, agent))),
      'Agent assigned'
    );
  }

  remove(): void {
    this.dialog.confirm('Delete this property?', 'Its details and photos are removed for good.', 'Delete', true).pipe(switchMap(() => this.properties.remove(this.id))).subscribe({
      next: () => { this.toastr.success('Property deleted'); this.router.navigate([this.auth.home, 'properties']); },
      error: () => undefined,
    });
  }

  private run(action: Observable<Property>, message: string): void {
    this.busy = true;
    action.pipe(catchError(() => EMPTY), finalize(() => (this.busy = false))).subscribe((property) => {
      this.property = property;
      this.toastr.success(message);
    });
  }
}
