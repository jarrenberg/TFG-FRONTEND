import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PremiumCheckoutRequest,
  PremiumCheckoutResponse,
  PremiumInvoiceSummaryResponse
} from '../models/premium.models';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class PremiumService {
  private readonly apiUrl = `${environment.apiBaseUrl}/api/premium`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  checkout(payload: PremiumCheckoutRequest): Observable<PremiumCheckoutResponse> {
    return this.http.post<PremiumCheckoutResponse>(`${this.apiUrl}/checkout`, payload).pipe(
      tap((response) => {
        if (response.session) {
          this.authService.saveSession(response.session);
        }
      })
    );
  }

  getMyInvoices(): Observable<PremiumInvoiceSummaryResponse[]> {
    return this.http.get<PremiumInvoiceSummaryResponse[]>(`${this.apiUrl}/invoices`);
  }

  downloadInvoicePdf(invoiceNumber: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/invoices/${encodeURIComponent(invoiceNumber)}/pdf`, {
      responseType: 'blob'
    });
  }
}
