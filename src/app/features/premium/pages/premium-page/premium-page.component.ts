import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { PremiumService } from '../../../../core/services/premium.service';
import { PremiumCheckoutResponse, PremiumPlanCode } from '../../../../core/models/premium.models';

interface SubscriptionPlan {
  code: 'FREE' | PremiumPlanCode;
  name: string;
  subtitle: string;
  price: number;
  cta: string;
  highlighted?: boolean;
  features: string[];
  footer?: string;
}

@Component({
  selector: 'app-premium-page',
  templateUrl: './premium-page.component.html',
  styleUrls: ['../../../dashboard/dashboard.component.css', './premium-page.component.css']
})
export class PremiumPageComponent {
  readonly plans: SubscriptionPlan[] = [
    {
      code: 'FREE',
      name: 'Gratis',
      subtitle: 'Inteligencia deportiva para empezar',
      price: 0,
      cta: 'Mantener Gratis',
      features: [
        'Acceso limitado al panel de partidos',
        'Búsquedas básicas de estadísticas',
        'Detalle de partidos disponible',
        'Historial y contexto ilimitados',
        'Ideal para uso ocasional'
      ],
      footer: 'Plan incluido por defecto.'
    },
    {
      code: 'PLUS',
      name: 'Plus',
      subtitle: 'Herramientas avanzadas para usuarios exigentes',
      price: 23,
      cta: 'Obtener Plus',
      features: [
        'Todo lo incluido en Go',
        'Modelos de predicción de partido propietario',
        'Análisis ampliado de equipos',
        'Mayor profundidad en estadísticas históricas',
        'Acceso prioritario a nuevas funciones',
        'Uso ampliado del sistema de predicciones'
      ],
      footer: 'Pensado para análisis intensivo.'
    }
  ];

  selectedPlan: SubscriptionPlan | null = null;
  loading = false;
  successMessage = '';
  errorMessage = '';
  lastInvoice: PremiumCheckoutResponse | null = null;

  checkoutForm = this.fb.nonNullable.group({
    nombreTitular: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    dni: ['', [Validators.required, Validators.pattern(/^([0-9]{8}[A-Za-z]|[XYZxyz][0-9]{7}[A-Za-z])$/)]],
    numeroTarjeta: ['', [Validators.required, Validators.pattern(/^[0-9\s-]{12,23}$/)]],
    mesCaducidad: [new Date().getMonth() + 1, [Validators.required, Validators.min(1), Validators.max(12)]],
    anioCaducidad: [new Date().getFullYear(), [Validators.required, Validators.min(new Date().getFullYear())]],
    cvv: ['', [Validators.required, Validators.pattern(/^[0-9]{3,4}$/)]]
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private premiumService: PremiumService,
    private router: Router
  ) {}

  get session() {
    return this.authService.getSession();
  }

  get isAdmin(): boolean {
    return (this.session?.role ?? '').toUpperCase() === 'ADMIN';
  }

  get isPremium(): boolean {
    return (this.session?.role ?? '').toUpperCase() === 'PREMIUM';
  }

  get isUser(): boolean {
    return (this.session?.role ?? '').toUpperCase() === 'USER';
  }

  get currentPlan(): string {
    return this.isPremium ? 'Premium' : 'Gratis';
  }

  get premiumExpiraEn(): string | null {
    return this.session?.premiumExpiraEn ?? null;
  }

  get selectedPlanAmount(): number {
    return this.selectedPlan?.price ?? 0;
  }

  volver(): void {
    this.router.navigate(['/dashboard/partidos']);
  }

  seleccionarPlan(plan: SubscriptionPlan): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.lastInvoice = null;

    if (plan.code === 'FREE') {
      this.selectedPlan = null;
      return;
    }

    if (!this.isUser) {
      this.errorMessage = 'Solo los usuarios con rol USER pueden contratar Premium.';
      this.selectedPlan = null;
      return;
    }

    this.selectedPlan = plan;
    this.checkoutForm.reset({
      nombreTitular: this.session?.username ?? '',
      dni: '',
      numeroTarjeta: '',
      mesCaducidad: new Date().getMonth() + 1,
      anioCaducidad: new Date().getFullYear(),
      cvv: ''
    });
  }

  cerrarPago(): void {
    if (this.loading) {
      return;
    }
    this.selectedPlan = null;
    this.errorMessage = '';
  }

  confirmarPago(): void {
    if (!this.selectedPlan || this.selectedPlan.code === 'FREE') {
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';
    this.lastInvoice = null;

    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();
      this.errorMessage = 'Revisa los datos del pago antes de continuar.';
      return;
    }

    const formValue = this.checkoutForm.getRawValue();
    this.loading = true;

    this.premiumService.checkout({
      plan: this.selectedPlan.code,
      nombreTitular: formValue.nombreTitular,
      dni: formValue.dni,
      numeroTarjeta: formValue.numeroTarjeta,
      mesCaducidad: Number(formValue.mesCaducidad),
      anioCaducidad: Number(formValue.anioCaducidad),
      cvv: formValue.cvv
    }).pipe(
      finalize(() => this.loading = false)
    ).subscribe({
      next: (response) => {
        this.successMessage = response.message || 'Pago realizado correctamente.';
        this.lastInvoice = response;
        this.selectedPlan = null;
        this.descargarFactura(response);
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'No se ha podido procesar el pago.';
      }
    });
  }

  descargarUltimaFactura(): void {
    if (this.lastInvoice) {
      this.descargarFactura(this.lastInvoice);
    }
  }

  logout(): void {
    this.authService.logout();
  }

  private descargarFactura(response: PremiumCheckoutResponse): void {
    const byteCharacters = atob(response.invoicePdfBase64);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = response.invoiceFileName || 'factura-premium.pdf';
    link.click();
    URL.revokeObjectURL(url);
  }
}
