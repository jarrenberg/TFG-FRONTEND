import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AuthInterceptor } from './core/interceptors/auth.interceptor';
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

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    DashboardComponent,
    PartidosPageComponent,
    PartidoDetallePageComponent,
    StatsPageComponent,
    StatsDetallePageComponent,
    AccountPageComponent,
    PremiumPageComponent,
    FavoritesPageComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    HttpClientModule
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
