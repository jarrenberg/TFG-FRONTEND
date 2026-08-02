import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { GuestGuard } from './core/guards/guest.guard';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { LoginComponent } from './features/login/login.component';
import { PartidoDetallePageComponent } from './features/partidos/pages/partido-detalle-page/partido-detalle-page.component';
import { PartidosPageComponent } from './features/partidos/pages/partidos-page/partidos-page.component';
import { RegisterComponent } from './features/register/register.component';
import { StatsDetallePageComponent } from './features/stats/pages/stats-detalle-page/stats-detalle-page.component';
import { StatsPageComponent } from './features/stats/pages/stats-page/stats-page.component';
import { AccountPageComponent } from './features/account/pages/account-page/account-page.component';
import { PremiumPageComponent } from './features/premium/pages/premium-page/premium-page.component';
import { FavoritesPageComponent } from './features/account/pages/favorites-page/favorites-page.component';

const USER_ROLES = ['USER', 'ADMIN', 'PREMIUM'];

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent, canActivate: [GuestGuard] },
  { path: 'registro', component: RegisterComponent, canActivate: [GuestGuard] },
  { path: 'dashboard', pathMatch: 'full', redirectTo: 'dashboard/partidos' },
  {
    path: 'dashboard/partidos',
    component: PartidosPageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  {
    path: 'dashboard/partidos/:id_partido',
    component: PartidoDetallePageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  {
    path: 'dashboard/stats',
    component: StatsPageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  {
    path: 'dashboard/stats/nombre/:nombre_equipo',
    component: StatsDetallePageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  {
    path: 'dashboard/stats/:id_equipo',
    component: StatsDetallePageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  {
    path: 'dashboard/premium',
    component: PremiumPageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  {
    path: 'dashboard/admin',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { roles: ['ADMIN'], defaultTab: 'admin' }
  },
  {
    path: 'dashboard/:username/favoritos',
    component: FavoritesPageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  {
    path: 'dashboard/:username',
    component: AccountPageComponent,
    canActivate: [AuthGuard],
    data: { roles: USER_ROLES }
  },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
