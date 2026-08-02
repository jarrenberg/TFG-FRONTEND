import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { EquipoSugerencia, FootballService, Partido, PageResponse, PrediccionResponse } from '../../../../core/services/football.service';

@Component({
  selector: 'app-partidos-page',
  templateUrl: './partidos-page.component.html',
  styleUrls: ['../../../dashboard/dashboard.component.css', '../../../stats/pages/stats-page/stats-page.component.css']
})
export class PartidosPageComponent implements OnInit {
  loading = false;
  errorMessage = '';
  successMessage = '';

  partidos: Partido[] = [];
  partidoDetalle: Partido | null = null;
  partidosEquipo: Partido[] = [];
  equipoNames: Record<number, string> = {};
  temporadasDisponibles: number[] = [];
  temporadaSeleccionada: number | null = null;

  filtroPartidoId: number | null = null;
  filtroEquipoNombre = '';
  sugerenciasEquipos: EquipoSugerencia[] = [];
  mostrarSugerenciasEquipos = false;
  prediccionLocalId: number | null = null;
  prediccionVisitanteId: number | null = null;
  prediccionManual: PrediccionResponse | null = null;
  loadingPrediccion = false;
  errorPrediccion = '';

  currentPage = 0;
  pageSize = 20;
  totalPages = 0;
  totalElements = 0;

  constructor(
    private authService: AuthService,
    private footballService: FootballService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cargarTemporadas();
    this.cargarPartidos();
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

  cargarPartidos(): void {
    this.filtroEquipoNombre = '';
    this.sugerenciasEquipos = [];
    this.mostrarSugerenciasEquipos = false;

    this.runRequest(() => {
      this.footballService.getAllPartidos({ page: this.currentPage, size: this.pageSize, temporada: this.temporadaSeleccionada }).subscribe({
        next: (response) => {
          this.partidos = this.footballService.extraerPartidos(response);
          this.cargarNombresEquipos(this.partidos);
          if ('totalPages' in response) {
            this.totalPages = response.totalPages;
            this.totalElements = response.totalElements;
          }
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se han podido cargar los partidos.')
      });
    });
  }


  cargarTemporadas(): void {
    this.footballService.getTemporadasPartidos().subscribe({
      next: (temporadas) => {
        this.temporadasDisponibles = temporadas ?? [];
      },
      error: () => {
        this.temporadasDisponibles = [];
      }
    });
  }

  aplicarFiltroTemporada(): void {
    this.currentPage = 0;
    this.cargarPartidos();
  }

  limpiarFiltroTemporada(): void {
    this.temporadaSeleccionada = null;
    this.aplicarFiltroTemporada();
  }

  formatMatchGoal(value?: number | null): string {
    return value === null || value === undefined ? '?' : String(value);
  }

  formatMatchResult(partido: Partido): string {
    return `${this.formatMatchGoal(partido.golesLocalFinal ?? null)} - ${this.formatMatchGoal(partido.golesVisitanteFinal ?? null)}`;
  }

  buscarPartidoPorId(): void {
    if (!this.filtroPartidoId) {
      this.errorMessage = 'Introduce un ID de partido válido.';
      return;
    }

    this.router.navigate(['/dashboard/partidos', this.filtroPartidoId]);
  }

  cargarPartidosEquipo(): void {
    const nombreEquipo = this.filtroEquipoNombre.trim();

    if (!nombreEquipo) {
      this.errorMessage = 'Introduce un nombre de equipo válido.';
      return;
    }

    this.mostrarSugerenciasEquipos = false;

    this.runRequest(() => {
      this.footballService.getPartidosByNombreEquipo(nombreEquipo).subscribe({
        next: (response) => {
          this.partidos = this.footballService.extraerPartidos(response);
          this.partidosEquipo = this.partidos;
          this.cargarNombresEquipos(this.partidos);
          this.currentPage = 0;
          this.totalElements = this.partidos.length;
          this.totalPages = this.partidos.length ? 1 : 0;
          this.successMessage = `${this.partidos.length} partido(s) encontrados para ${nombreEquipo}.`;
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se han podido cargar los partidos del equipo.')
      });
    });
  }

  onNombreEquipoInput(): void {
    const termino = this.filtroEquipoNombre.trim();

    if (termino.length < 1) {
      this.sugerenciasEquipos = [];
      this.mostrarSugerenciasEquipos = false;
      return;
    }

    this.footballService.buscarEquiposPorNombre(termino).subscribe({
      next: (equipos) => {
        this.sugerenciasEquipos = equipos ?? [];
        this.mostrarSugerenciasEquipos = this.sugerenciasEquipos.length > 0;
      },
      error: () => {
        this.sugerenciasEquipos = [];
        this.mostrarSugerenciasEquipos = false;
      }
    });
  }

  onNombreEquipoFocus(): void {
    if (this.filtroEquipoNombre.trim()) {
      this.onNombreEquipoInput();
    }
  }

  ocultarSugerenciasConRetraso(): void {
    setTimeout(() => {
      this.mostrarSugerenciasEquipos = false;
    }, 180);
  }

  seleccionarSugerenciaEquipo(equipo: EquipoSugerencia): void {
    this.filtroEquipoNombre = equipo.nombreEquipo;
    this.mostrarSugerenciasEquipos = false;
    this.cargarPartidosEquipo();
  }

  verDetalles(partido: Partido): void {
    if (!partido.id) {
      this.errorMessage = 'Este partido no tiene ID válido para consultar detalles.';
      return;
    }

    this.router.navigate(['/dashboard/partidos', partido.id]);
  }


  consultarPrediccionManual(): void {
    if (!this.isPremiumOrAdmin) {
      this.errorPrediccion = '';
      this.prediccionManual = null;
      return;
    }

    if (!this.prediccionLocalId || !this.prediccionVisitanteId) {
      this.errorPrediccion = 'Introduce el ID del equipo local y el ID del equipo visitante.';
      this.prediccionManual = null;
      return;
    }

    if (this.prediccionLocalId === this.prediccionVisitanteId) {
      this.errorPrediccion = 'El equipo local y el visitante no pueden ser el mismo.';
      this.prediccionManual = null;
      return;
    }

    this.loadingPrediccion = true;
    this.errorPrediccion = '';
    this.prediccionManual = null;

    this.footballService.predecirGanador(this.prediccionLocalId, this.prediccionVisitanteId).subscribe({
      next: (response) => {
        this.prediccionManual = response;
        this.loadingPrediccion = false;
      },
      error: (error) => {
        this.loadingPrediccion = false;
        this.errorPrediccion = error.error?.mensaje || error.error?.message || 'No se ha podido calcular la predicción.';
      }
    });
  }

  usarEquiposParaPrediccion(partido: Partido): void {
    if (!this.isPremiumOrAdmin) {
      this.errorPrediccion = '';
      this.prediccionManual = null;
      return;
    }

    const localId = this.getLocalTeamId(partido);
    const visitanteId = this.getVisitorTeamId(partido);

    if (!localId || !visitanteId) {
      this.errorPrediccion = 'Este partido no tiene IDs de equipos válidos para calcular la predicción.';
      return;
    }

    this.prediccionLocalId = localId;
    this.prediccionVisitanteId = visitanteId;
    this.consultarPrediccionManual();
  }

  getProbabilityValue(probability?: string | null): number {
    if (!probability) {
      return 0;
    }

    const value = Number(String(probability).replace('%', '').replace(',', '.').trim());
    return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
  }

  formatScore(value?: number | null): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return '0.00';
    }

    return Number(value).toFixed(2);
  }

  pageChange(page: number): void {
    if (page < 0 || page >= this.totalPages || page === this.currentPage) {
      return;
    }
    this.currentPage = page;
    this.cargarPartidos();
  }

  getPages(): number[] {
    const pages: number[] = [];
    const maxVisible = 7;
    let start = Math.max(0, this.currentPage - Math.floor(maxVisible / 2));
    let end = start + maxVisible - 1;
    if (end >= this.totalPages) {
      end = this.totalPages - 1;
      start = Math.max(0, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }


  getLocalName(partido: Partido): string {
    const equipoLocal = partido.equipoLocal;

    if (typeof equipoLocal === 'string') {
      return equipoLocal;
    }

    if (typeof equipoLocal === 'number') {
      return this.equipoNames[equipoLocal] || 'Equipo local';
    }

    const nombrePlano = (partido as any).nombreEquipoLocal || (partido as any).equipoLocalNombre;
    const idLocal = this.getLocalTeamId(partido);

    return equipoLocal?.nombreEquipo || nombrePlano || partido.local || (idLocal ? this.equipoNames[idLocal] : '') || 'Equipo local';
  }

  getVisitorName(partido: Partido): string {
    const equipoVisitante = partido.equipoVisitante;

    if (typeof equipoVisitante === 'string') {
      return equipoVisitante;
    }

    if (typeof equipoVisitante === 'number') {
      return this.equipoNames[equipoVisitante] || 'Equipo visitante';
    }

    const nombrePlano = (partido as any).nombreEquipoVisitante || (partido as any).equipoVisitanteNombre;
    const idVisitante = this.getVisitorTeamId(partido);

    return equipoVisitante?.nombreEquipo || nombrePlano || partido.visitante || (idVisitante ? this.equipoNames[idVisitante] : '') || 'Equipo visitante';
  }

  private cargarNombresEquipos(partidos: Partido[]): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    const ids = Array.from(new Set(
      partidos
        .flatMap((partido) => [this.getLocalTeamId(partido), this.getVisitorTeamId(partido)])
        .filter((id): id is number => typeof id === 'number' && id > 0 && !this.equipoNames[id])
    ));

    if (!ids.length) {
      return;
    }

    const requests = ids.map((id) =>
      this.footballService.getEstadisticasEquipo(id).pipe(
        map((equipo) => ({ id, nombre: equipo.nombreEquipo })),
        catchError(() => of({ id, nombre: '' }))
      )
    );

    forkJoin(requests).subscribe((equipos) => {
      equipos.forEach((equipo) => {
        if (equipo.nombre) {
          this.equipoNames[equipo.id] = equipo.nombre;
        }
      });
    });
  }

  private getLocalTeamId(partido: Partido): number | null {
    const equipoLocal = partido.equipoLocal;

    if (typeof equipoLocal === 'number') {
      return equipoLocal;
    }

    return partido.idEquipoLocal ?? equipoLocal?.id ?? null;
  }

  private getVisitorTeamId(partido: Partido): number | null {
    const equipoVisitante = partido.equipoVisitante;

    if (typeof equipoVisitante === 'number') {
      return equipoVisitante;
    }

    return partido.idEquipoVisitante ?? equipoVisitante?.id ?? null;
  }

  logout(): void {
    this.authService.logout();
  }

  private runRequest(action: () => void): void {
    this.clearMessages();
    this.loading = true;
    action();
  }

  private clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.errorPrediccion = '';
  }

  private handleError(error: HttpErrorResponse, fallback: string): void {
    this.loading = false;
    this.successMessage = '';
    this.errorMessage = error.error?.mensaje || error.error?.message || fallback;
  }
}
