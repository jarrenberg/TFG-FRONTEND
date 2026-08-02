import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import {
  EstadisticasEquipo,
  EstadisticasGlobal,
  FootballService,
  Partido,
  PrediccionResponse
} from '../../core/services/football.service';

type TabActiva = 'partidos' | 'estadisticas' | 'prediccion' | 'admin';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  activeTab: TabActiva = 'partidos';
  loading = false;
  errorMessage = '';
  successMessage = '';

  partidos: Partido[] = [];
  partidoDetalle: Partido | null = null;
  estadisticasGlobales: EstadisticasGlobal | null = null;
  estadisticasEquipo: EstadisticasEquipo | null = null;
  prediccion: PrediccionResponse | null = null;
  partidosEquipo: Partido[] = [];
  respuestaAdmin = '';

  filtroPartidoId: number | null = null;
  filtroEquipoId: number | null = null;
  filtroEquipoNombre: string = '';
  prediccionLocalId: number | null = null;
  prediccionVisitanteId: number | null = null;
  codigoLiga = '140';
  readonly codigosLigaPermitidos = ['140', '4335'];
  anyo = '2023';

  partidoForm: Partido = this.crearPartidoVacio();

  constructor(
    private authService: AuthService,
    private footballService: FootballService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.activeTab = this.route.snapshot.data['defaultTab'] ?? 'partidos';
    this.cargarPartidos();

    if (this.isAdminOrPremium) {
      this.cargarEstadisticasGlobales();
    }
  }

  get session() {
    return this.authService.getSession();
  }

  get isAdminOrPremium(): boolean {
    const role = (this.session?.role ?? '').toUpperCase();
    return role.includes('ADMIN') || role.includes('PREMIUM');
  }

  get tokenExpiration(): string {
    const token = this.session?.token;

    if (!token) {
      return 'Sin token';
    }

    const expiration = this.authService.getTokenExpirationDate(token);
    return expiration ? expiration.toLocaleString('es-ES') : 'No disponible';
  }

  formatMatchGoal(value?: number | null): string {
    return value === null || value === undefined ? '?' : String(value);
  }

  formatMatchResult(partido: Partido): string {
    return `${this.formatMatchGoal(partido.golesLocalFinal ?? null)} - ${this.formatMatchGoal(partido.golesVisitanteFinal ?? null)}`;
  }

  cargarPartidos(): void {
    this.runRequest(() => {
      this.footballService.getAllPartidos().subscribe({
        next: (response) => {
          this.partidos = this.footballService.extraerPartidos(response);
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se han podido cargar los partidos.')
      });
    });
  }

  buscarPartidoPorId(): void {
    if (!this.filtroPartidoId) {
      this.errorMessage = 'Introduce un ID de partido válido.';
      return;
    }

    this.runRequest(() => {
      this.footballService.getPartidoById(this.filtroPartidoId as number).subscribe({
        next: (response) => {
          this.partidoDetalle = response;
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se ha encontrado el partido solicitado.')
      });
    });
  }

  cargarPartidosEquipo(): void {
    if (!this.filtroEquipoId) {
      this.errorMessage = 'Introduce un ID de equipo válido.';
      return;
    }

    this.runRequest(() => {
      this.footballService.getPartidosByEquipo(this.filtroEquipoId as number).subscribe({
        next: (response) => {
          this.partidosEquipo = this.footballService.extraerPartidos(response);
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se han podido cargar los partidos del equipo.')
      });
    });
  }

  cargarEstadisticasGlobales(): void {
    if (!this.isAdminOrPremium) {
      return;
    }

    this.footballService.getEstadisticasGlobales().subscribe({
      next: (response) => this.estadisticasGlobales = response,
      error: () => this.estadisticasGlobales = null
    });
  }

  cargarEstadisticasEquipo(): void {
    if (!this.isAdminOrPremium) {
      return;
    }

    if (!this.filtroEquipoId) {
      this.errorMessage = 'Introduce un ID de equipo válido.';
      return;
    }

    this.runRequest(() => {
      this.footballService.getEstadisticasEquipo(this.filtroEquipoId as number).subscribe({
        next: (response) => {
          this.estadisticasEquipo = response;
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se han podido cargar las estadísticas del equipo.')
      });
    });
  }

  cargarEstadisticasEquipoPorNombre(): void {
    if (!this.isAdminOrPremium) {
      return;
    }

    const nombre = this.filtroEquipoNombre.trim();

    if (!nombre) {
      this.errorMessage = 'Introduce un nombre de equipo válido.';
      return;
    }

    this.runRequest(() => {
      this.footballService.getEstadisticasEquipoPorNombre(nombre).subscribe({
        next: (response) => {
          this.estadisticasEquipo = response;
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se han podido cargar las estadísticas del equipo por nombre.')
      });
    });
  }

  lanzarPrediccion(): void {
    if (!this.isAdminOrPremium) {
      this.prediccion = null;
      return;
    }

    if (!this.prediccionLocalId || !this.prediccionVisitanteId) {
      this.errorMessage = 'Introduce ID de equipo local e ID de equipo visitante.';
      return;
    }

    this.runRequest(() => {
      this.footballService.predecirGanador(this.prediccionLocalId as number, this.prediccionVisitanteId as number).subscribe({
        next: (response) => {
          this.prediccion = response;
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se ha podido calcular la predicción.')
      });
    });
  }

  guardarPartido(): void {
    if (!this.partidoForm.id) {
      this.errorMessage = 'El partido necesita ID porque el backend usa ID manual, no autoincremental.';
      return;
    }

    const payload = this.normalizarPartido(this.partidoForm);

    this.runRequest(() => {
      this.footballService.crearPartido(payload).subscribe({
        next: () => {
          this.successMessage = 'Partido creado correctamente.';
          this.loading = false;
          this.cargarPartidos();
        },
        error: (error) => this.handleError(error, 'No se ha podido crear el partido. Revisa rol ADMIN y datos obligatorios.')
      });
    });
  }

  actualizarPartido(): void {
    if (!this.partidoForm.id) {
      this.errorMessage = 'Introduce el ID del partido que quieres actualizar.';
      return;
    }

    const payload = this.normalizarPartido(this.partidoForm);

    this.runRequest(() => {
      this.footballService.actualizarPartido(this.partidoForm.id as number, payload).subscribe({
        next: () => {
          this.successMessage = 'Partido actualizado correctamente.';
          this.loading = false;
          this.cargarPartidos();
        },
        error: (error) => this.handleError(error, 'No se ha podido actualizar el partido. Revisa rol ADMIN y datos.')
      });
    });
  }

  eliminarPartido(): void {
    if (!this.partidoForm.id) {
      this.errorMessage = 'Introduce el ID del partido que quieres eliminar.';
      return;
    }

    this.runRequest(() => {
      this.footballService.eliminarPartido(this.partidoForm.id as number).subscribe({
        next: () => {
          this.successMessage = 'Partido eliminado correctamente.';
          this.loading = false;
          this.partidoForm = this.crearPartidoVacio();
          this.cargarPartidos();
        },
        error: (error) => this.handleError(error, 'No se ha podido eliminar el partido. Revisa rol ADMIN.')
      });
    });
  }

  private validarDatosImportacionExportacion(): boolean {
    this.codigoLiga = this.codigoLiga.trim();
    this.anyo = this.anyo.trim();

    if (!this.codigoLiga || !this.anyo) {
      this.errorMessage = 'Introduce código de liga y año.';
      return false;
    }

    if (!this.codigosLigaPermitidos.includes(this.codigoLiga)) {
      this.errorMessage = 'El código de liga solo puede ser 140 o 4335.';
      return false;
    }

    return true;
  }

  importarPartidos(): void {
    if (!this.validarDatosImportacionExportacion()) {
      return;
    }

    this.runRequest(() => {
      this.footballService.importarPartidos(this.codigoLiga.trim(), this.anyo.trim()).subscribe({
        next: (response) => {
          this.respuestaAdmin = response?.mensaje ?? response?.message ?? 'Importación ejecutada.';
          this.successMessage = this.respuestaAdmin;
          this.loading = false;
          this.cargarPartidos();
          this.cargarEstadisticasGlobales();
        },
        error: (error) => this.handleError(error, 'No se ha podido importar. Necesitas rol ADMIN o PREMIUM.')
      });
    });
  }

  exportarPartidos(): void {
    if (!this.validarDatosImportacionExportacion()) {
      return;
    }

    this.runRequest(() => {
      this.footballService.exportarPartidos(this.codigoLiga.trim(), this.anyo.trim()).subscribe({
        next: (response) => {
          this.respuestaAdmin = response;
          this.successMessage = 'Exportación ejecutada. Revisa la respuesta del backend.';
          this.loading = false;
        },
        error: (error) => this.handleError(error, 'No se ha podido exportar. Necesitas rol ADMIN o PREMIUM.')
      });
    });
  }

  editarDesdeTabla(partido: Partido): void {
    this.activeTab = 'admin';
    this.partidoForm = {
      ...partido,
      idEquipoLocal: partido.idEquipoLocal ?? partido.equipoLocal?.id ?? null,
      idEquipoVisitante: partido.idEquipoVisitante ?? partido.equipoVisitante?.id ?? null,
      golesLocalFinal: partido.golesLocalFinal ?? partido.golesLocal ?? null,
      golesVisitanteFinal: partido.golesVisitanteFinal ?? partido.golesVisitante ?? null
    };
  }

  resetFormulario(): void {
    this.partidoForm = this.crearPartidoVacio();
    this.clearMessages();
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

  private crearPartidoVacio(): Partido {
    return {
      id: null,
      fecha: new Date().toISOString().slice(0, 16),
      nombreCompeticion: 'La Liga',
      pais: 'Spain',
      nombreEstadio: '',
      idEquipoLocal: null,
      idEquipoVisitante: null,
      golesLocalHalftime: 0,
      golesVisitanteHalftime: 0,
      golesLocalFinal: 0,
      golesVisitanteFinal: 0
    };
  }

  private normalizarPartido(partido: Partido): Partido {
    return {
      ...partido,
      equipoLocal: partido.idEquipoLocal ? { id: partido.idEquipoLocal } : partido.equipoLocal,
      equipoVisitante: partido.idEquipoVisitante ? { id: partido.idEquipoVisitante } : partido.equipoVisitante
    };
  }
}
