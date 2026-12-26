import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AppError } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { readyToSubmit } from '../../shared/helpers/forms';

@Component({ selector: 'ep-login', templateUrl: './login.component.html' })
export class LoginComponent {
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  saving = false;
  showPassword = false;
  error = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private route: ActivatedRoute, private router: Router) {}

  submit(): void {
    if (!readyToSubmit(this.form)) return;
    this.saving = true;
    this.error = '';
    this.auth.login(this.form.getRawValue()).subscribe({
      // The router only accepts in-app paths, and RoleGuard corrects a link to another role's area.
      next: () => this.router.navigateByUrl(this.route.snapshot.queryParams['returnUrl'] ?? this.auth.home),
      error: (err: AppError) => {
        this.error = err.message;
        this.saving = false;
      },
    });
  }
}
