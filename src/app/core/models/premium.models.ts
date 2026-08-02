import { AuthResponse } from './auth.models';

export type PremiumPlanCode = 'PLUS';

export interface PremiumCheckoutRequest {
  plan: PremiumPlanCode;
  nombreTitular: string;
  dni: string;
  numeroTarjeta: string;
  mesCaducidad: number;
  anioCaducidad: number;
  cvv: string;
}

export interface PremiumCheckoutResponse {
  message: string;
  plan: PremiumPlanCode;
  amount: number;
  invoiceNumber: string;
  invoiceFileName: string;
  invoicePdfBase64: string;
  session: AuthResponse;
}

export interface PremiumInvoiceSummaryResponse {
  id: number;
  invoiceNumber: string;
  fileName: string;
  plan: PremiumPlanCode;
  amount: number;
  fechaCreacion: string;
}
