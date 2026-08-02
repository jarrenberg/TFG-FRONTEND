import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { FootballService, Partido, PartidoFavorito } from '../../../../core/services/football.service';

@Component({
  selector: 'app-favorites-page',
  templateUrl: './favorites-page.component.html',
  styleUrls: ['../../../dashboard/dashboard.component.css']
})
export class FavoritesPageComponent implements OnInit {
  usernameParam = '';
  favoritos: PartidoFavorito[] = [];
  loadingFavoritos = false;
  favoritosErrorMessage = '';

  constructor(
    private authService: AuthService,
    private footballService: FootballService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.usernameParam = this.route.snapshot.paramMap.get('username') ?? '';

    if (!this.session) {
      this.router.navigate(['/login']);
      return;
    }

    if (this.session.username && this.usernameParam !== this.session.username) {
      this.router.navigate(['/dashboard', this.session.username, 'favoritos']);
      return;
    }

    this.cargarFavoritos();
  }

  get session() {
    return this.authService.getSession();
  }

  get isAdmin(): boolean {
    return (this.session?.role ?? '').toUpperCase() === 'ADMIN';
  }

  cargarFavoritos(): void {
    this.loadingFavoritos = true;
    this.favoritosErrorMessage = '';

    this.footballService.listarPartidosFavoritos().subscribe({
      next: (response) => {
        this.favoritos = response ?? [];
        this.loadingFavoritos = false;
      },
      error: (error: HttpErrorResponse) => {
        this.favoritos = [];
        this.loadingFavoritos = false;
        this.favoritosErrorMessage = error.error?.mensaje || error.error?.message || 'No se han podido cargar los partidos favoritos.';
      }
    });
  }

  eliminarFavorito(favorito: PartidoFavorito): void {
    if (!favorito.idPartido) {
      return;
    }

    this.footballService.eliminarPartidoFavorito(favorito.idPartido).subscribe({
      next: () => {
        this.favoritos = this.favoritos.filter(item => item.idPartido !== favorito.idPartido);
      },
      error: (error: HttpErrorResponse) => {
        this.favoritosErrorMessage = error.error?.mensaje || error.error?.message || 'No se ha podido eliminar el favorito.';
      }
    });
  }

  verDetalleFavorito(favorito: PartidoFavorito): void {
    this.router.navigate(['/dashboard/partidos', favorito.idPartido]);
  }

  getLocalName(partido: Partido): string {
    const equipoLocal = partido.equipoLocal;

    if (typeof equipoLocal === 'string') {
      return equipoLocal;
    }

    return equipoLocal?.nombreEquipo || partido.local || String(partido.idEquipoLocal ?? 'Equipo local');
  }

  getVisitorName(partido: Partido): string {
    const equipoVisitante = partido.equipoVisitante;

    if (typeof equipoVisitante === 'string') {
      return equipoVisitante;
    }

    return equipoVisitante?.nombreEquipo || partido.visitante || String(partido.idEquipoVisitante ?? 'Equipo visitante');
  }

  formatMatchGoal(value?: number | null): string {
    return value === null || value === undefined ? '?' : String(value);
  }

  formatMatchResult(partido: Partido): string {
    return `${this.formatMatchGoal(partido.golesLocalFinal ?? null)} - ${this.formatMatchGoal(partido.golesVisitanteFinal ?? null)}`;
  }

  volver(): void {
    this.router.navigate(['/dashboard/partidos']);
  }

  logout(): void {
    this.authService.logout();
  }
}
