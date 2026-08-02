import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { EstadisticasEquipo, FootballService, Partido } from '../../../../core/services/football.service';

@Component({
  selector: 'app-stats-detalle-page',
  templateUrl: './stats-detalle-page.component.html',
  styleUrls: ['../../../dashboard/dashboard.component.css', './stats-detalle-page.component.css']
})
export class StatsDetallePageComponent implements OnInit {
  loading = false;
  errorMessage = '';

  estadisticasEquipo: EstadisticasEquipo | null = null;
  partidosEquipo: Partido[] = [];
  todosLosPartidosEquipo: Partido[] = [];
  equipoNames: Record<number, string> = {};
  usaPaginacionCliente = false;

  currentPartidosEquipoPage = 0;
  partidosEquipoPageSize = 20;
  totalPartidosEquipoPages = 0;
  totalPartidosEquipoElements = 0;

  constructor(
    private authService: AuthService,
    private footballService: FootballService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.isPremiumOrAdmin) {
      this.estadisticasEquipo = null;
      this.partidosEquipo = [];
      this.todosLosPartidosEquipo = [];
      return;
    }

    const nombreEquipo = this.route.snapshot.paramMap.get('nombre_equipo');

    if (nombreEquipo) {
      this.cargarDetalleEquipoPorNombre(nombreEquipo);
      return;
    }

    const idEquipo = Number(this.route.snapshot.paramMap.get('id_equipo'));

    if (!idEquipo) {
      this.errorMessage = 'ID o nombre de equipo no válido.';
      return;
    }

    this.cargarDetalleEquipo(idEquipo);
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

  cargarDetalleEquipo(idEquipo: number): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.footballService.getEstadisticasEquipo(idEquipo).subscribe({
      next: (response) => {
        this.estadisticasEquipo = response;
        this.equipoNames[response.idEquipo] = response.nombreEquipo;
        this.currentPartidosEquipoPage = 0;
        this.cargarPartidosEquipo(idEquipo);
      },
      error: (error) => this.handleError(error, 'No se han podido cargar las estadísticas detalladas del equipo.')
    });
  }

  cargarDetalleEquipoPorNombre(nombreEquipo: string): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.footballService.getEstadisticasEquipoPorNombre(nombreEquipo).subscribe({
      next: (response) => {
        this.estadisticasEquipo = response;
        this.equipoNames[response.idEquipo] = response.nombreEquipo;
        this.currentPartidosEquipoPage = 0;
        this.cargarPartidosEquipo(response.idEquipo);
      },
      error: (error) => this.handleError(error, 'No se han podido cargar las estadísticas detalladas del equipo por nombre.')
    });
  }

  cargarPartidosEquipo(idEquipo: number): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    this.loading = true;

    this.footballService.getPartidosByEquipo(idEquipo, {
      page: this.currentPartidosEquipoPage,
      size: this.partidosEquipoPageSize
    }).subscribe({
      next: (response) => {
        const partidos = this.footballService.extraerPartidos(response);

        if (this.esRespuestaPaginada(response)) {
          this.usaPaginacionCliente = false;
          this.partidosEquipo = partidos;
          this.totalPartidosEquipoPages = response.totalPages;
          this.totalPartidosEquipoElements = response.totalElements;
        } else {
          this.usaPaginacionCliente = true;
          this.todosLosPartidosEquipo = partidos;
          this.totalPartidosEquipoElements = partidos.length;
          this.totalPartidosEquipoPages = Math.ceil(partidos.length / this.partidosEquipoPageSize);
          this.aplicarPaginacionClientePartidosEquipo();
        }

        this.cargarNombresEquipos(this.partidosEquipo);
        this.loading = false;
      },
      error: () => {
        this.partidosEquipo = [];
        this.todosLosPartidosEquipo = [];
        this.totalPartidosEquipoPages = 0;
        this.totalPartidosEquipoElements = 0;
        this.loading = false;
      }
    });
  }

  pageChangePartidosEquipo(page: number): void {
    if (!this.estadisticasEquipo || page < 0 || page >= this.totalPartidosEquipoPages || page === this.currentPartidosEquipoPage) {
      return;
    }

    this.currentPartidosEquipoPage = page;

    if (this.usaPaginacionCliente) {
      this.aplicarPaginacionClientePartidosEquipo();
      this.cargarNombresEquipos(this.partidosEquipo);
      return;
    }

    this.cargarPartidosEquipo(this.estadisticasEquipo.idEquipo);
  }

  getPartidosEquipoPages(): number[] {
    const pages: number[] = [];
    const maxVisible = 7;
    let start = Math.max(0, this.currentPartidosEquipoPage - Math.floor(maxVisible / 2));
    let end = start + maxVisible - 1;

    if (end >= this.totalPartidosEquipoPages) {
      end = this.totalPartidosEquipoPages - 1;
      start = Math.max(0, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  }

  getPartidosEquipoDesde(): number {
    if (!this.totalPartidosEquipoElements) {
      return 0;
    }

    return (this.currentPartidosEquipoPage * this.partidosEquipoPageSize) + 1;
  }

  getPartidosEquipoHasta(): number {
    return Math.min((this.currentPartidosEquipoPage + 1) * this.partidosEquipoPageSize, this.totalPartidosEquipoElements);
  }

  private esRespuestaPaginada(response: any): response is { content: Partido[]; totalPages: number; totalElements: number } {
    return !!response && Array.isArray(response.content) && typeof response.totalPages === 'number' && typeof response.totalElements === 'number';
  }

  private aplicarPaginacionClientePartidosEquipo(): void {
    const start = this.currentPartidosEquipoPage * this.partidosEquipoPageSize;
    const end = start + this.partidosEquipoPageSize;
    this.partidosEquipo = this.todosLosPartidosEquipo.slice(start, end);
  }


  getTeamName(): string {
    return this.estadisticasEquipo?.nombreEquipo || 'Equipo';
  }

  getTeamLogo(): string {
    const estadisticas = this.estadisticasEquipo as any;

    if (estadisticas?.logoEquipo) {
      return estadisticas.logoEquipo;
    }

    if (estadisticas?.imagen) {
      return estadisticas.imagen;
    }

    if (estadisticas?.logo) {
      return estadisticas.logo;
    }

    if (estadisticas?.linkLogoEquipo) {
      return estadisticas.linkLogoEquipo;
    }

    const idEquipo = this.estadisticasEquipo?.idEquipo;
    const partidoRelacionado = this.partidosEquipo.find((partido) =>
      partido.idEquipoLocal === idEquipo || partido.idEquipoVisitante === idEquipo ||
      partido.equipoLocal?.id === idEquipo || partido.equipoVisitante?.id === idEquipo
    );

    if (!partidoRelacionado || !idEquipo) {
      return '';
    }

    if (partidoRelacionado.idEquipoLocal === idEquipo) {
      return partidoRelacionado.logoEquipoLocal || partidoRelacionado.equipoLocal?.logoEquipo || '';
    }

    if (partidoRelacionado.idEquipoVisitante === idEquipo) {
      return partidoRelacionado.logoEquipoVisitante || partidoRelacionado.equipoVisitante?.logoEquipo || '';
    }

    if (partidoRelacionado.equipoLocal?.id === idEquipo) {
      return partidoRelacionado.equipoLocal?.logoEquipo || partidoRelacionado.logoEquipoLocal || '';
    }

    if (partidoRelacionado.equipoVisitante?.id === idEquipo) {
      return partidoRelacionado.equipoVisitante?.logoEquipo || partidoRelacionado.logoEquipoVisitante || '';
    }

    return '';
  }

  getTeamInitial(teamName: string): string {
    return (teamName || '?').trim().charAt(0).toUpperCase();
  }

  formatMatchGoal(value?: number | null): string {
    return value === null || value === undefined ? '?' : String(value);
  }

  formatMatchResult(partido: Partido): string {
    return `${this.formatMatchGoal(partido.golesLocalFinal ?? null)} - ${this.formatMatchGoal(partido.golesVisitanteFinal ?? null)}`;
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


  getSignedNumber(value: number | null | undefined): string {
    const numeric = value ?? 0;
    return numeric > 0 ? `+${numeric}` : `${numeric}`;
  }

  getGoalDifferenceClass(value: number | null | undefined): string {
    const numeric = value ?? 0;

    if (numeric > 0) {
      return 'success';
    }

    if (numeric < 0) {
      return 'danger';
    }

    return 'warning';
  }

  getFormResultClass(result: string): string {
    const normalized = result.trim().toUpperCase();

    if (normalized === 'V') {
      return 'form-win';
    }

    if (normalized === 'E') {
      return 'form-draw';
    }

    if (normalized === 'D') {
      return 'form-loss';
    }

    return 'form-empty';
  }

  getFormaUltimosCinco(): string[] {
    const formaCalculada = this.getUltimosCincoPartidosJugados()
      .map((partido) => this.getResultadoEquipoEnPartido(partido))
      .filter((result): result is string => !!result);

    if (formaCalculada.length) {
      return formaCalculada;
    }

    const forma = this.estadisticasEquipo?.formaUltimosCinco;

    if (!forma) {
      return [];
    }

    return forma.split('-').map((result) => result.trim()).filter((result) => !!result);
  }

  getPuntosUltimosCincoJugados(): number {
    const forma = this.getFormaUltimosCinco();

    if (!forma.length) {
      return this.estadisticasEquipo?.puntosUltimosCinco ?? 0;
    }

    return forma.reduce((total, result) => {
      const normalized = result.trim().toUpperCase();

      if (normalized === 'V') {
        return total + 3;
      }

      if (normalized === 'E') {
        return total + 1;
      }

      return total;
    }, 0);
  }

  formatTextoConFechaEsp(value?: string | null): string {
    if (!value) {
      return 'Sin datos';
    }

    return value.replace(/(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}:\d{2})(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?/g, (_match, datePart: string) => {
      const [year, month, day] = datePart.split('-');
      return `${day}/${month}/${year}`;
    });
  }

  private getUltimosCincoPartidosJugados(): Partido[] {
    return [...this.todosLosPartidosEquipo, ...this.partidosEquipo]
      .filter((partido, index, partidos) => {
        const id = partido.id;
        const firstIndex = partidos.findIndex((item) => item.id === id);
        return id === null || id === undefined || firstIndex === index;
      })
      .filter((partido) => this.esPartidoJugado(partido))
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
      .slice(0, 5);
  }

  private esPartidoJugado(partido: Partido): boolean {
    return this.getGolesLocalPartido(partido) !== null && this.getGolesVisitantePartido(partido) !== null;
  }

  private getGolesLocalPartido(partido: Partido): number | null {
    return partido.golesLocalFinal ?? partido.golesLocal ?? null;
  }

  private getGolesVisitantePartido(partido: Partido): number | null {
    return partido.golesVisitanteFinal ?? partido.golesVisitante ?? null;
  }

  private getResultadoEquipoEnPartido(partido: Partido): string | null {
    const idEquipo = this.estadisticasEquipo?.idEquipo;
    const golesLocal = this.getGolesLocalPartido(partido);
    const golesVisitante = this.getGolesVisitantePartido(partido);

    if (!idEquipo || golesLocal === null || golesVisitante === null) {
      return null;
    }

    const esLocal = this.getLocalTeamId(partido) === idEquipo;
    const esVisitante = this.getVisitorTeamId(partido) === idEquipo;

    if (!esLocal && !esVisitante) {
      return null;
    }

    const golesEquipo = esLocal ? golesLocal : golesVisitante;
    const golesRival = esLocal ? golesVisitante : golesLocal;

    if (golesEquipo > golesRival) {
      return 'V';
    }

    if (golesEquipo < golesRival) {
      return 'D';
    }

    return 'E';
  }

  onLogoError(event: Event): void {
    const image = event.target as HTMLImageElement;
    image.style.display = 'none';
  }

  verDetallePartido(idPartido: number | null): void {
    if (!idPartido) {
      return;
    }

    this.router.navigate(['/dashboard/partidos', idPartido]);
  }

  volver(): void {
    this.router.navigate(['/dashboard/stats']);
  }

  logout(): void {
    this.authService.logout();
  }

  private handleError(error: HttpErrorResponse, fallback: string): void {
    this.loading = false;
    this.errorMessage = error.error?.mensaje || error.error?.message || fallback;
  }
}
