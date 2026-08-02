import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PremiumInvoiceSummaryResponse } from '../../../../core/models/premium.models';
import { AuthService } from '../../../../core/services/auth.service';
import { PremiumService } from '../../../../core/services/premium.service';

@Component({
  selector: 'app-account-page',
  templateUrl: './account-page.component.html',
  styleUrls: ['../../../dashboard/dashboard.component.css']
})
export class AccountPageComponent implements OnInit {
  usernameParam = '';
  showPasswordForm = false;
  changingPassword = false;
  passwordSuccessMessage = '';
  passwordErrorMessage = '';

  invoices: PremiumInvoiceSummaryResponse[] = [];
  loadingInvoices = false;
  downloadingInvoiceNumber = '';
  invoiceErrorMessage = '';

  passwordForm = this.fb.group({
    currentPassword: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
    newPassword: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
    confirmNewPassword: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]]
  });

  constructor(
    private authService: AuthService,
    private premiumService: PremiumService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder
  ) { }

  ngOnInit(): void {
    this.usernameParam = this.route.snapshot.paramMap.get('username') ?? '';

    if (!this.session) {
      this.router.navigate(['/login']);
      return;
    }

    if (this.session.username && this.usernameParam !== this.session.username) {
      this.router.navigate(['/dashboard', this.session.username]);
      return;
    }

    this.loadInvoices();
  }

  get session() {
    return this.authService.getSession();
  }

  get isAdmin(): boolean {
    return (this.session?.role ?? '').toUpperCase() === 'ADMIN';
  }

  togglePasswordForm(): void {
    this.showPasswordForm = !this.showPasswordForm;
    this.passwordSuccessMessage = '';
    this.passwordErrorMessage = '';

    if (!this.showPasswordForm) {
      this.passwordForm.reset();
    }
  }

  loadInvoices(): void {
    this.loadingInvoices = true;
    this.invoiceErrorMessage = '';

    this.premiumService.getMyInvoices().subscribe({
      next: (invoices) => {
        this.invoices = invoices;
        this.loadingInvoices = false;
      },
      error: (error: HttpErrorResponse) => {
        this.loadingInvoices = false;
        this.invoiceErrorMessage = this.extractErrorMessage(error);
      }
    });
  }

  downloadInvoice(invoice: PremiumInvoiceSummaryResponse): void {
    this.downloadingInvoiceNumber = invoice.invoiceNumber;
    this.invoiceErrorMessage = '';

    this.premiumService.downloadInvoicePdf(invoice.invoiceNumber).subscribe({
      next: (blob) => {
        this.downloadingInvoiceNumber = '';
        this.saveBlob(blob, invoice.fileName);
      },
      error: (error: HttpErrorResponse) => {
        this.downloadingInvoiceNumber = '';
        this.invoiceErrorMessage = this.extractErrorMessage(error);
      }
    });
  }

  changePassword(): void {
    this.passwordSuccessMessage = '';
    this.passwordErrorMessage = '';

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      this.passwordErrorMessage = 'Revisa los campos de la contraseña antes de continuar.';
      return;
    }

    const currentPassword = this.passwordForm.value.currentPassword ?? '';
    const newPassword = this.passwordForm.value.newPassword ?? '';
    const confirmNewPassword = this.passwordForm.value.confirmNewPassword ?? '';

    if (newPassword !== confirmNewPassword) {
      this.passwordErrorMessage = 'La nueva contraseña y su confirmación no coinciden.';
      return;
    }

    if (currentPassword === newPassword) {
      this.passwordErrorMessage = 'La nueva contraseña debe ser distinta a la contraseña actual.';
      return;
    }

    this.changingPassword = true;

    this.authService.changePassword({
      currentPassword,
      newPassword,
      confirmNewPassword
    }).subscribe({
      next: (response) => {
        this.changingPassword = false;
        this.passwordSuccessMessage = response.message || 'Contraseña actualizada correctamente';
        this.passwordErrorMessage = '';
        this.passwordForm.reset();
        setTimeout(() => {
          this.logout();
        }, 5000);
      },
      error: (error: HttpErrorResponse) => {
        this.changingPassword = false;
        this.passwordSuccessMessage = '';
        this.passwordErrorMessage = this.extractErrorMessage(error);

        this.passwordForm.controls.currentPassword.reset();
        this.passwordForm.controls.currentPassword.markAsTouched();
      }
    });

  }

  volver(): void {
    this.router.navigate(['/dashboard/partidos']);
  }

  logout(): void {
    this.authService.logout();
  }

  private saveBlob(blob: Blob, fileName: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'factura.pdf';
    link.click();
    window.URL.revokeObjectURL(url);
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (error.error?.message) {
      return error.error.message;
    }

    if (error.error?.errors) {
      const firstError = Object.values(error.error.errors)[0];
      if (typeof firstError === 'string') {
        return firstError;
      }
    }

    if (error.status === 401 || error.status === 403) {
      return 'No se ha podido completar la operación. Comprueba tu sesión.';
    }

    return 'No se ha podido completar la operación. Inténtalo de nuevo.';
  }
}
