import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { AppError } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { matches, notBlank, PHONE, strongPassword } from '../../shared/validators';

@Component({ selector: 'ep-profile', templateUrl: './profile.component.html' })
export class ProfileComponent {
  readonly user = this.auth.user;
  readonly role = this.auth.role;
  savingProfile = false;
  savingPassword = false;
  readonly form = this.fb.nonNullable.group({
    name: [this.user?.name ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(80), notBlank]],
    phone: [this.user?.phone ?? '', PHONE],
    profile: this.fb.nonNullable.group({
      preferredCity: [this.user?.profile?.preferredCity ?? ''],
      companyName: [this.user?.profile?.companyName ?? ''],
      address: [this.user?.profile?.address ?? ''],
      licenseNo: [this.user?.profile?.licenseNo ?? ''],
      city: [this.user?.profile?.city ?? ''],
    }),
  });
  readonly passwordForm = this.fb.nonNullable.group(
    { currentPassword: ['', Validators.required], newPassword: ['', [Validators.required, strongPassword]], confirm: ['', Validators.required] },
    { validators: matches('newPassword', 'confirm') }
  );

  constructor(private fb: FormBuilder, private auth: AuthService, private toastr: ToastrService) {}

  save(): void {
    if (!readyToSubmit(this.form)) return;
    this.savingProfile = true;
    this.auth.updateProfile(this.form.getRawValue()).subscribe({
      next: () => { this.savingProfile = false; this.toastr.success('Profile saved'); },
      error: (err: AppError) => { this.savingProfile = false; applyServerErrors(this.form, err); },
    });
  }

  changePassword(): void {
    if (!readyToSubmit(this.passwordForm)) return;
    this.savingPassword = true;
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.auth.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => { this.savingPassword = false; this.passwordForm.reset(); this.toastr.success('Password changed. Other devices are signed out'); },
      error: () => (this.savingPassword = false),
    });
  }
}
