import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { EquipoSugerencia, EstadisticasEquipo, EstadisticasGlobal, FootballService, Partido } from '../../../../core/services/football.service';

@Component({
  selector: 'app-stats-page',
  templateUrl: './stats-page.component.html',
  styleUrls: ['../../../dashboard/dashboard.component.css', './stats-page.component.css']
})
export class StatsPageComponent implements OnInit {
  loading = false;
  errorMessage = '';
  successMessage = '';

  estadisticasGlobales: EstadisticasGlobal | null = null;
  estadisticasEquipo: EstadisticasEquipo | null = null;

  filtroEquipoId: number | null = null;
  filtroEquipoNombre = '';

  equiposSugeridos: EstadisticasEquipo[] = [];
  sugerenciasFiltradas: EquipoSugerencia[] = [];
  mostrarSugerencias = false;

  constructor(
    private authService: AuthService,
    private footballService: FootballService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.isPremiumOrAdmin) {
      this.estadisticasGlobales = null;
      this.estadisticasEquipo = null;
      this.equiposSugeridos = [];
      this.sugerenciasFiltradas = [];
      return;
    }

    this.cargarEstadisticasGlobales();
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

  cargarEstadisticasGlobales(): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    this.footballService.getEstadisticasGlobales().subscribe({
      next: (response) => this.estadisticasGlobales = response,
      error: () => this.estadisticasGlobales = null
    });
  }

  cargarEstadisticasEquipoPorNombre(): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    const nombre = this.filtroEquipoNombre.trim();

    if (!nombre) {
      this.errorMessage = 'Introduce un nombre de equipo válido.';
      return;
    }

    this.mostrarSugerencias = false;
    this.router.navigate(['/dashboard/stats/nombre', nombre]);
  }

  onNombreEquipoInput(): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    this.cargarSugerenciasEquiposPorNombre();
  }

  onNombreEquipoFocus(): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    this.cargarSugerenciasEquiposPorNombre();
  }

  ocultarSugerenciasConRetraso(): void {
    setTimeout(() => {
      this.mostrarSugerencias = false;
    }, 180);
  }

  seleccionarSugerencia(equipo: EquipoSugerencia): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    this.filtroEquipoNombre = equipo.nombreEquipo;
    this.mostrarSugerencias = false;
    this.router.navigate(['/dashboard/stats', this.getSugerenciaId(equipo)]);
  }


  private cargarSugerenciasEquiposPorNombre(): void {
    if (!this.isPremiumOrAdmin) {
      return;
    }

    const termino = this.filtroEquipoNombre.trim();

    if (!termino || termino.length < 1) {
      this.sugerenciasFiltradas = [];
      this.mostrarSugerencias = false;
      return;
    }

    this.footballService.buscarEquiposPorNombre(termino).subscribe({
      next: (equipos) => {
        this.sugerenciasFiltradas = (equipos ?? [])
          .filter((equipo) => !!equipo.nombreEquipo && !!this.getSugerenciaId(equipo))
          .slice(0, 8);
        this.mostrarSugerencias = this.sugerenciasFiltradas.length > 0;
      },
      error: () => {
        this.sugerenciasFiltradas = [];
        this.mostrarSugerencias = false;
      }
    });
  }

  private resolverEquiposDesdePartidos(partidos: Partido[]): void {
    const equiposConNombre = new Map<number, EstadisticasEquipo>();
    const idsPendientes = new Set<number>();

    partidos.forEach((partido) => {
      this.extraerEquipoDePartido(partido, true, equiposConNombre, idsPendientes);
      this.extraerEquipoDePartido(partido, false, equiposConNombre, idsPendientes);
    });

    const requests = Array.from(idsPendientes)
      .filter((id) => !equiposConNombre.has(id))
      .map((id) =>
        this.footballService.getEstadisticasEquipo(id).pipe(
          map((equipo) => equipo),
          catchError(() => of(null))
        )
      );

    if (!requests.length) {
      this.setEquiposSugeridos(Array.from(equiposConNombre.values()));
      return;
    }

    forkJoin(requests).subscribe((equipos) => {
      equipos.forEach((equipo) => {
        if (equipo?.idEquipo && equipo.nombreEquipo) {
          equiposConNombre.set(equipo.idEquipo, equipo);
        }
      });

      this.setEquiposSugeridos(Array.from(equiposConNombre.values()));
    });
  }

  private extraerEquipoDePartido(
    partido: Partido,
    esLocal: boolean,
    equiposConNombre: Map<number, EstadisticasEquipo>,
    idsPendientes: Set<number>
  ): void {
    const equipo = esLocal ? partido.equipoLocal : partido.equipoVisitante;
    const idEquipo = this.getTeamId(partido, esLocal);
    const nombrePlano = esLocal
      ? ((partido as any).nombreEquipoLocal || (partido as any).equipoLocalNombre || partido.local)
      : ((partido as any).nombreEquipoVisitante || (partido as any).equipoVisitanteNombre || partido.visitante);
    const nombreEquipo = typeof equipo === 'string' ? equipo : equipo?.nombreEquipo || nombrePlano;
    const logoEquipo = esLocal
      ? (partido.logoEquipoLocal || equipo?.logoEquipo || null)
      : (partido.logoEquipoVisitante || equipo?.logoEquipo || null);

    if (idEquipo && nombreEquipo) {
      equiposConNombre.set(idEquipo, {
        idEquipo,
        nombreEquipo,
        logoEquipo,
        mediaGolesPorPartido: 0,
        porcentajeVictorias: 0,
        porcentajeDerrotas: 0,
        porcentajeEmpates: 0
      });
      return;
    }

    if (idEquipo) {
      idsPendientes.add(idEquipo);
    }
  }

  private setEquiposSugeridos(equipos: EstadisticasEquipo[]): void {
    this.equiposSugeridos = equipos
      .filter((equipo) => !!equipo.nombreEquipo)
      .sort((a, b) => a.nombreEquipo.localeCompare(b.nombreEquipo));
    this.filtrarSugerencias();
  }

  private filtrarSugerencias(): void {
    const termino = this.normalizarTexto(this.filtroEquipoNombre);

    if (!termino || termino.length < 1) {
      this.sugerenciasFiltradas = [];
      this.mostrarSugerencias = false;
      return;
    }

    this.sugerenciasFiltradas = this.equiposSugeridos
      .filter((equipo) => this.normalizarTexto(equipo.nombreEquipo).includes(termino))
      .map((equipo) => ({
        idEquipo: equipo.idEquipo,
        nombreEquipo: equipo.nombreEquipo,
        logoEquipo: equipo.logoEquipo ?? equipo.imagen ?? equipo.logo ?? equipo.linkLogoEquipo ?? null
      }))
      .slice(0, 8);

    this.mostrarSugerencias = this.sugerenciasFiltradas.length > 0;
  }

  private getSugerenciaId(equipo: EquipoSugerencia): number {
    return Number((equipo as any).idEquipo ?? (equipo as any).id ?? 0);
  }

  private normalizarTexto(value: string): string {
    return (value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  private getTeamId(partido: Partido, esLocal: boolean): number | null {
    const equipo = esLocal ? partido.equipoLocal : partido.equipoVisitante;

    if (typeof equipo === 'number') {
      return equipo;
    }

    return esLocal
      ? (partido.idEquipoLocal ?? equipo?.id ?? null)
      : (partido.idEquipoVisitante ?? equipo?.id ?? null);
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
  }

  private handleError(error: HttpErrorResponse, fallback: string): void {
    this.loading = false;
    this.successMessage = '';
    this.errorMessage = error.error?.mensaje || error.error?.message || fallback;
  }
}
