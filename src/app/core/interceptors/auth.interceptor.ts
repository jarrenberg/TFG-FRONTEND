import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();

    const isPublicAuthEndpoint =
      req.url.includes('/api/auth/login') ||
      req.url.includes('/api/auth/register');

    const request = token && !isPublicAuthEndpoint
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        })
      : req;

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        const isChangePasswordEndpoint = req.url.includes('/api/auth/change-password');
        if (error.status === 401 && !isChangePasswordEndpoint) {
          this.authService.logout();
        }

        return throwError(() => error);
      })
    );
  }
}
