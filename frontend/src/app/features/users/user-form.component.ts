import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { AppError, RoleKey, User } from '../../core/models';
import { UserService } from '../../core/services/user.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { notBlank, PHONE, strongPassword } from '../../shared/validators';

@Component({ selector: 'ep-user-form', templateUrl: './user-form.component.html' })
export class UserFormComponent implements OnInit {
  @Input() user: User | null = null;
  @Input() role?: RoleKey;
  @Output() saved = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  saving = false;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80), notBlank]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', PHONE],
    role: ['AGENT' as RoleKey],
    password: ['', [Validators.required, strongPassword]],
    profile: this.fb.nonNullable.group({
      preferredCity: [''], companyName: [''], address: [''], licenseNo: [''], city: [''],
      experienceYears: [0, [Validators.min(0), Validators.max(60)]],
      commissionRate: [2, [Validators.min(0), Validators.max(100)]],
    }),
  });

  constructor(private fb: FormBuilder, private users: UserService, private toastr: ToastrService) {}

  get selectedRole(): RoleKey { return this.form.controls.role.value; }

  ngOnInit(): void {
    if (this.role) this.form.controls.role.setValue(this.role);
    if (!this.user) return;
    this.form.patchValue({ ...this.user, role: this.user.role.key, profile: this.user.profile ?? {} });
    this.form.controls.password.disable();
    this.form.controls.email.disable();
  }

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.users.save(this.form.value, this.user?.id).subscribe({
      next: () => {
        this.toastr.success(this.user ? 'Changes saved' : 'Account created');
        this.saved.emit();
      },
      error: (err: AppError) => {
        this.saving = false;
        applyServerErrors(this.form, err);
      },
    });
  }
}
