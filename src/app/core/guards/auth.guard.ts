import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const session = this.authService.getSession();

    if (!session) {
      return this.router.createUrlTree(['/login']);
    }

    const allowedRoles = (route.data['roles'] as string[] | undefined)?.map((role) => role.toUpperCase());

    if (!allowedRoles?.length) {
      return true;
    }

    const userRole = (session.role ?? '').toUpperCase();
    return allowedRoles.includes(userRole) ? true : this.router.createUrlTree(['/dashboard/partidos']);
  }
}
