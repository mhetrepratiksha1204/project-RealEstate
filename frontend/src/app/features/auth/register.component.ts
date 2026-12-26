import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AppError } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { applyServerErrors, readyToSubmit } from '../../shared/helpers/forms';
import { matches, notBlank, PHONE, strongPassword } from '../../shared/validators';

@Component({ selector: 'ep-register', templateUrl: './register.component.html' })
export class RegisterComponent {
  readonly form = this.fb.nonNullable.group(
    {
      role: ['BUYER'],
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80), notBlank]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', PHONE],
      password: ['', [Validators.required, strongPassword]],
      confirm: ['', Validators.required],
    },
    { validators: matches('password', 'confirm') }
  );
  readonly roles = [
    { key: 'BUYER', label: 'Buy or rent', icon: 'fa-magnifying-glass' },
    { key: 'SELLER', label: 'Sell or let', icon: 'fa-house' },
  ];
  saving = false;
  error = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.error = '';
    const { confirm, ...data } = this.form.getRawValue();
    this.auth.register(data).subscribe({
      next: () => this.router.navigateByUrl(this.auth.home),
      error: (err: AppError) => {
        this.saving = false;
        this.error = err.message;
        applyServerErrors(this.form, err);
      },
    });
  }
}
