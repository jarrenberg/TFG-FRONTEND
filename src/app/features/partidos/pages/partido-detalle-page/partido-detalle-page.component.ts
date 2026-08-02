import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { FootballService, Partido, PrediccionResponse } from '../../../../core/services/football.service';

@Component({
  selector: 'app-partido-detalle-page',
  templateUrl: './partido-detalle-page.component.html',
  styleUrls: ['../../../dashboard/dashboard.component.css', './partido-detalle-page.component.css']
})
export class PartidoDetallePageComponent implements OnInit {
  loading = false;
  errorMessage = '';
  partido: Partido | null = null;
  prediccion: PrediccionResponse | null = null;
  loadingPrediccion = false;
  errorPrediccion = '';
  esFavorito = false;
  loadingFavorito = false;
  favoritoMessage = '';

  constructor(
    private authService: AuthService,
    private footballService: FootballService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id_partido'));

    if (!id) {
      this.errorMessage = 'ID de partido no válido.';
      return;
    }

    this.cargarPartido(id);
  }

  get session() {
    return this.authService.getSession();
  }

  get isAdmin(): boolean {
    return (this.session?.role ?? '').toUpperCase() === 'ADMIN';
  }

  get isPremiumOrAdmin(): boolean {
    const role = (this.session?.role ?? '').toUpperCase();
    return role.includes('PREMIUM') || role.includes('ADMIN');
  }

  cargarPartido(id: number): void {
    this.loading = true;
    this.errorMessage = '';

    this.footballService.getPartidoById(id).subscribe({
      next: (response) => {
        this.partido = response;
        this.loading = false;

        this.cargarEstadoFavorito(response.id);

        if (this.isPremiumOrAdmin) {
          this.cargarPrediccionDelPartido();
        }
      },
      error: (error) => this.handleError(error, 'No se ha podido cargar el detalle del partido.')
    });
  }


  cargarEstadoFavorito(partidoId?: number | null): void {
    if (!partidoId) {
      this.esFavorito = false;
      return;
    }

    this.footballService.getEstadoPartidoFavorito(partidoId).subscribe({
      next: (response) => {
        this.esFavorito = response.favorito;
      },
      error: () => {
        this.esFavorito = false;
      }
    });
  }

  toggleFavorito(): void {
    const partidoId = this.partido?.id;

    if (!partidoId || this.loadingFavorito) {
      return;
    }

    this.loadingFavorito = true;
    this.favoritoMessage = '';

    const eraFavorito = this.esFavorito;
    const request$: Observable<unknown> = eraFavorito
      ? this.footballService.eliminarPartidoFavorito(partidoId)
      : this.footballService.guardarPartidoFavorito(partidoId);

    request$.subscribe({
      next: () => {
        this.esFavorito = !eraFavorito;
        this.loadingFavorito = false;
        this.favoritoMessage = this.esFavorito
          ? 'Partido añadido a favoritos.'
          : 'Partido eliminado de favoritos.';
      },
      error: (error: HttpErrorResponse) => {
        this.loadingFavorito = false;
        this.favoritoMessage = '';
        this.errorMessage = error.error?.mensaje || error.error?.message || 'No se ha podido actualizar el favorito.';
      }
    });
  }

  cargarPrediccionDelPartido(): void {
    if (!this.isPremiumOrAdmin) {
      this.prediccion = null;
      this.errorPrediccion = '';
      return;
    }

    const localId = this.getLocalTeamIdAsNumber();
    const visitanteId = this.getVisitorTeamIdAsNumber();

    this.prediccion = null;
    this.errorPrediccion = '';

    if (!localId || !visitanteId) {
      this.errorPrediccion = 'No se puede calcular la predicción porque faltan los IDs de los equipos.';
      return;
    }

    this.loadingPrediccion = true;

    this.footballService.predecirGanador(localId, visitanteId).subscribe({
      next: (response) => {
        this.prediccion = response;
        this.loadingPrediccion = false;
      },
      error: (error) => {
        this.loadingPrediccion = false;
        this.errorPrediccion = error.error?.mensaje || error.error?.message || 'No se ha podido cargar la predicción del partido.';
      }
    });
  }

  getLocalName(): string {
    const equipoLocal = this.partido?.equipoLocal;

    if (typeof equipoLocal === 'string') {
      return equipoLocal;
    }

    return equipoLocal?.nombreEquipo || this.partido?.local || String(this.partido?.idEquipoLocal ?? 'Equipo local');
  }

  getVisitorName(): string {
    const equipoVisitante = this.partido?.equipoVisitante;

    if (typeof equipoVisitante === 'string') {
      return equipoVisitante;
    }

    return equipoVisitante?.nombreEquipo || this.partido?.visitante || String(this.partido?.idEquipoVisitante ?? 'Equipo visitante');
  }

  getLocalLogo(): string {
    const equipoLocal = this.partido?.equipoLocal;

    if (typeof equipoLocal === 'object' && equipoLocal?.logoEquipo) {
      return equipoLocal.logoEquipo;
    }

    return this.partido?.logoEquipoLocal || '';
  }

  getVisitorLogo(): string {
    const equipoVisitante = this.partido?.equipoVisitante;

    if (typeof equipoVisitante === 'object' && equipoVisitante?.logoEquipo) {
      return equipoVisitante.logoEquipo;
    }

    return this.partido?.logoEquipoVisitante || '';
  }

  getLocalTeamId(): number | string {
    const equipoLocal = this.partido?.equipoLocal;

    if (typeof equipoLocal === 'object' && equipoLocal?.id) {
      return equipoLocal.id;
    }

    return this.partido?.idEquipoLocal || 'No disponible';
  }

  getVisitorTeamId(): number | string {
    const equipoVisitante = this.partido?.equipoVisitante;

    if (typeof equipoVisitante === 'object' && equipoVisitante?.id) {
      return equipoVisitante.id;
    }

    return this.partido?.idEquipoVisitante || 'No disponible';
  }

  getTeamInitial(teamName: string): string {
    return (teamName || '?').trim().charAt(0).toUpperCase();
  }


  getPredictionClass(): string {
    const prediccion = (this.prediccion?.prediccion || '').toLowerCase();

    if (prediccion.includes('empate')) {
      return 'draw';
    }

    if (prediccion.includes((this.prediccion?.equipoLocal || '').toLowerCase())) {
      return 'local';
    }

    if (prediccion.includes((this.prediccion?.equipoVisitante || '').toLowerCase())) {
      return 'visitor';
    }

    return '';
  }

  getProbabilityValue(probability?: string | null): number {
    if (!probability) {
      return 0;
    }

    const value = Number(String(probability).replace('%', '').replace(',', '.').trim());
    return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
  }

  formatMatchGoal(value?: number | null): string {
    return value === null || value === undefined ? '?' : String(value);
  }

  formatScore(value?: number | null): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return '0.00';
    }

    return Number(value).toFixed(2);
  }

  private getLocalTeamIdAsNumber(): number | null {
    const equipoLocal = this.partido?.equipoLocal;

    if (typeof equipoLocal === 'object' && equipoLocal?.id) {
      return Number(equipoLocal.id);
    }

    if (typeof equipoLocal === 'number') {
      return equipoLocal;
    }

    return this.partido?.idEquipoLocal ? Number(this.partido.idEquipoLocal) : null;
  }

  private getVisitorTeamIdAsNumber(): number | null {
    const equipoVisitante = this.partido?.equipoVisitante;

    if (typeof equipoVisitante === 'object' && equipoVisitante?.id) {
      return Number(equipoVisitante.id);
    }

    if (typeof equipoVisitante === 'number') {
      return equipoVisitante;
    }

    return this.partido?.idEquipoVisitante ? Number(this.partido.idEquipoVisitante) : null;
  }

  onLogoError(event: Event): void {
    const image = event.target as HTMLImageElement;
    image.style.display = 'none';
  }

  volver(): void {
    this.router.navigate(['/dashboard/partidos']);
  }

  logout(): void {
    this.authService.logout();
  }

  private handleError(error: HttpErrorResponse, fallback: string): void {
    this.loading = false;
    this.errorMessage = error.error?.mensaje || error.error?.message || fallback;
  }
}
