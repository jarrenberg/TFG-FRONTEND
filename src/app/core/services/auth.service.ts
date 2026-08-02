import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiMessageResponse,
  AuthResponse,
  ChangePasswordRequest,
  DecodedJwtPayload,
  LoginRequest,
  RegisterRequest,
  UsuarioResponse
} from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${environment.apiBaseUrl}/api/auth`;
  private readonly storageKey = 'apuestas_auth';
  private readonly sessionSubject = new BehaviorSubject<AuthResponse | null>(this.readStoredSession());

  readonly session$ = this.sessionSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    this.ensureValidSessionOnStartup();
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, payload).pipe(
      tap((response) => this.saveSession(response))
    );
  }

  register(payload: RegisterRequest): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(`${this.apiUrl}/register`, payload);
  }

  changePassword(payload: ChangePasswordRequest): Observable<ApiMessageResponse> {
    return this.http.post<ApiMessageResponse>(`${this.apiUrl}/change-password`, payload);
  }

  getSession(): AuthResponse | null {
    const session = this.sessionSubject.value;

    if (session && this.isTokenExpired(session.token)) {
      this.logout(false);
      return null;
    }

    return session;
  }

  getToken(): string | null {
    return this.getSession()?.token ?? null;
  }

  isLoggedIn(): boolean {
    return !!this.getSession();
  }

  isTokenExpired(token: string): boolean {
    const payload = this.decodeJwt(token);

    if (!payload?.exp) {
      return false;
    }

    return payload.exp * 1000 <= Date.now();
  }

  getTokenExpirationDate(token: string): Date | null {
    const payload = this.decodeJwt(token);
    return payload?.exp ? new Date(payload.exp * 1000) : null;
  }

  logout(redirectToLogin = true): void {
    localStorage.removeItem(this.storageKey);
    this.sessionSubject.next(null);

    if (redirectToLogin) {
      this.router.navigate(['/login']);
    }
  }

  saveSession(session: AuthResponse): void {
    localStorage.setItem(this.storageKey, JSON.stringify(session));
    this.sessionSubject.next(session);
  }

  private ensureValidSessionOnStartup(): void {
    const session = this.sessionSubject.value;

    if (!session) {
      return;
    }

    if (this.isTokenExpired(session.token)) {
      this.logout(false);
    }
  }

  private readStoredSession(): AuthResponse | null {
    const raw = localStorage.getItem(this.storageKey);

    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as AuthResponse;
    } catch {
      localStorage.removeItem(this.storageKey);
      return null;
    }
  }

  private decodeJwt(token: string): DecodedJwtPayload | null {
    const parts = token.split('.');

    if (parts.length !== 3) {
      return null;
    }

    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
      const json = atob(padded);
      return JSON.parse(json) as DecodedJwtPayload;
    } catch {
      return null;
    }
  }
}
