import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ValidationErrorResponse } from '../../core/models/auth.models';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  loading = false;
  errorMessage = '';
  successMessage = '';

  readonly form = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]]
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;

    this.authService.register(this.form.getRawValue() as { username: string; email: string; password: string }).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Cuenta creada correctamente. Ya puedes iniciar sesión.';
        this.form.reset();
        setTimeout(() => this.router.navigate(['/login']), 900);
      },
      error: (error: HttpErrorResponse) => {
        this.loading = false;
        const body = error.error as ValidationErrorResponse;
        this.errorMessage = body?.errors
          ? Object.values(body.errors).join(' · ')
          : body?.message || 'No se ha podido completar el registro.';
      }
    });
  }
}
