import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Equipo {
  id: number | null;
  nombreEquipo?: string;
  logoEquipo?: string;
}

export interface EquipoSugerencia {
  idEquipo?: number;
  id?: number;
  nombreEquipo: string;
  logoEquipo?: string | null;
}

export interface Partido {
  id: number | null;
  fecha: string;
  nombreCompeticion: string;
  pais: string;
  nombreEstadio?: string;
  equipoLocal?: any;
  equipoVisitante?: any;
  logoEquipoLocal?: string | null;
  logoEquipoVisitante?: string | null;
  idEquipoLocal?: number | null;
  idEquipoVisitante?: number | null;
  golesVisitanteHalftime?: number | null;
  golesLocalHalftime?: number | null;
  golesLocalFinal?: number | null;
  golesVisitanteFinal?: number | null;
  local?: string;
  visitante?: string;
  golesLocal?: number;
  golesVisitante?: number | null;
  temporada?: number | null;
  _links?: Record<string, unknown>;
}

export interface PageableInfo {
  pageNumber: number;
  pageSize: number;
  sort: { sorted: boolean; unsorted: boolean; empty: boolean };
  offset: number;
  paged: boolean;
  unpaged: boolean;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
  pageable?: PageableInfo;
  numberOfElements: number;
}

export interface HateoasCollection<T> {
  _embedded?: Record<string, T[]>;
  _links?: Record<string, unknown>;
}

export interface PaginationParams {
  page?: number;
  size?: number;
  temporada?: number | null;
}

export interface EstadisticasGlobal {
  mediaGolesPorPartidoGlobal: number;
  promedioMediaGolesPorEquipo: number;
  porcentajePartidosConMinimoUnGol: number;

  totalPartidos?: number;
  totalGoles?: number;
  totalGolesLocales?: number;
  totalGolesVisitantes?: number;
  mediaGolesLocalesPorPartido?: number;
  mediaGolesVisitantesPorPartido?: number;

  porcentajeVictoriasLocales?: number;
  porcentajeVictoriasVisitantes?: number;
  porcentajeEmpates?: number;
  porcentajeAmbosMarcan?: number;
  porcentajeMasDosCincoGoles?: number;

  equipoMasGoleador?: string;
  golesEquipoMasGoleador?: number;
  equipoMenosGoleado?: string;
  golesContraEquipoMenosGoleado?: number;
  equipoMejorGolaveras?: string;
  mejorGolaveras?: number;
  equipoPeorGolaveras?: string;
  peorGolaveras?: number;
}

export interface EstadisticasEquipo {
  idEquipo: number;
  nombreEquipo: string;
  logoEquipo?: string | null;
  imagen?: string | null;
  logo?: string | null;
  linkLogoEquipo?: string | null;
  mediaGolesPorPartido: number;
  porcentajeVictorias: number;
  porcentajeDerrotas: number;
  porcentajeEmpates: number;

  partidosJugados?: number;
  partidosLocal?: number;
  partidosVisitante?: number;

  victorias?: number;
  empates?: number;
  derrotas?: number;
  victoriasLocal?: number;
  empatesLocal?: number;
  derrotasLocal?: number;
  victoriasVisitante?: number;
  empatesVisitante?: number;
  derrotasVisitante?: number;

  golesFavor?: number;
  golesContra?: number;
  golaveras?: number;
  golesFavorLocal?: number;
  golesContraLocal?: number;
  golaverasLocal?: number;
  golesFavorVisitante?: number;
  golesContraVisitante?: number;
  golaverasVisitante?: number;

  puntos?: number;
  puntosPorPartido?: number;
  mediaGolesFavor?: number;
  mediaGolesContra?: number;
  mediaGolesFavorLocal?: number;
  mediaGolesContraLocal?: number;
  mediaGolesFavorVisitante?: number;
  mediaGolesContraVisitante?: number;

  porcentajeVictoriasLocal?: number;
  porcentajeEmpatesLocal?: number;
  porcentajeDerrotasLocal?: number;
  porcentajeVictoriasVisitante?: number;
  porcentajeEmpatesVisitante?: number;
  porcentajeDerrotasVisitante?: number;

  porcentajePartidosMarcando?: number;
  porcentajePartidosEncajando?: number;
  porcentajePorteriaCero?: number;
  porcentajeAmbosMarcan?: number;
  porcentajeMasDosCincoGoles?: number;

  formaUltimosCinco?: string;
  puntosUltimosCinco?: number;
  rachaActual?: string;
  mayorVictoria?: string;
  mayorDerrota?: string;
}

export interface PrediccionResponse {
  idEquipoLocal: number;
  equipoLocal: string;
  idEquipoVisitante: number;
  equipoVisitante: string;
  scoreLocal: number;
  scoreVisitante: number;
  probabilidadVictoriaLocal: string;
  probabilidadEmpate: string;
  probabilidadVictoriaVisitante: string;
  prediccion: string;
}

export interface PartidoFavorito {
  id: number;
  idUsuario: number;
  idPartido: number;
  fechaCreacion: string;
  partido: Partido;
}

export interface PartidoFavoritoEstado {
  idPartido: number;
  favorito: boolean;
}

export interface ApiMessage {
  message?: string;
  mensaje?: string;
  estado?: string;
  enlaces?: Record<string, string>;
}

@Injectable({
  providedIn: 'root'
})
export class FootballService {
  private readonly baseUrl = environment.apiBaseUrl;
  private readonly apiV1 = `${this.baseUrl}/api/v1`;
  private readonly footballApi = `${this.baseUrl}/api/football`;

  constructor(private http: HttpClient) {}

  getAllPartidos(params: PaginationParams = {}): Observable<PageResponse<Partido>> {
    const { page = 0, size = 20, temporada = null } = params;
    const httpParams: Record<string, string | number> = { page, size };

    if (temporada !== null && temporada !== undefined) {
      httpParams['temporada'] = temporada;
    }

    return this.http.get<PageResponse<Partido>>(`${this.apiV1}/partidos`, {
      params: httpParams
    });
  }

  getTemporadasPartidos(): Observable<number[]> {
    return this.http.get<number[]>(`${this.apiV1}/partidos/temporadas`);
  }

  getPartidoById(id: number): Observable<Partido> {
    return this.http.get<Partido>(`${this.apiV1}/partidos/${id}`);
  }

  crearPartido(partido: Partido): Observable<unknown> {
    return this.http.post(`${this.apiV1}/partidos`, partido);
  }

  actualizarPartido(id: number, partido: Partido): Observable<unknown> {
    return this.http.put(`${this.apiV1}/partidos/${id}`, partido);
  }

  eliminarPartido(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiV1}/partidos/${id}`);
  }

  getPartidosByEquipo(idEquipo: number, params: PaginationParams = {}): Observable<PageResponse<Partido> | Partido[]> {
    const { page = 0, size = 20 } = params;
    return this.http.get<PageResponse<Partido> | Partido[]>(`${this.apiV1}/equipos/${idEquipo}/partidos`, {
      params: { page, size }
    });
  }

  getPartidosByNombreEquipo(nombreEquipo: string): Observable<Partido[]> {
    return this.http.get<Partido[]>(`${this.apiV1}/partidos/equipo/buscar`, {
      params: { nombre: nombreEquipo }
    });
  }

  buscarEquiposPorNombre(nombreEquipo: string): Observable<EquipoSugerencia[]> {
    return this.http.get<EquipoSugerencia[]>(`${this.apiV1}/equipos/buscar`, {
      params: { nombre: nombreEquipo }
    });
  }

  getEstadisticasGlobales(): Observable<EstadisticasGlobal> {
    return this.http.get<EstadisticasGlobal>(`${this.apiV1}/estadisticas/global`);
  }

  getEstadisticasEquipo(idEquipo: number): Observable<EstadisticasEquipo> {
    return this.http.get<EstadisticasEquipo>(`${this.apiV1}/estadisticas/equipos/${idEquipo}`);
  }

  getEstadisticasEquipoPorNombre(nombreEquipo: string): Observable<EstadisticasEquipo> {
    return this.http.get<EstadisticasEquipo>(`${this.apiV1}/estadisticas/equipos/buscar`, {
      params: { nombre: nombreEquipo }
    });
  }

  getEstadisticasEquipoDesdeEquipoController(idEquipo: number): Observable<EstadisticasEquipo> {
    return this.http.get<EstadisticasEquipo>(`${this.apiV1}/equipos/${idEquipo}/estadisticas`);
  }

  listarPartidosFavoritos(): Observable<PartidoFavorito[]> {
    return this.http.get<PartidoFavorito[]>(`${this.apiV1}/favoritos`);
  }

  getEstadoPartidoFavorito(partidoId: number): Observable<PartidoFavoritoEstado> {
    return this.http.get<PartidoFavoritoEstado>(`${this.apiV1}/favoritos/partidos/${partidoId}`);
  }

  guardarPartidoFavorito(partidoId: number): Observable<PartidoFavorito> {
    return this.http.post<PartidoFavorito>(`${this.apiV1}/favoritos/partidos/${partidoId}`, {});
  }

  eliminarPartidoFavorito(partidoId: number): Observable<PartidoFavoritoEstado> {
    return this.http.delete<PartidoFavoritoEstado>(`${this.apiV1}/favoritos/partidos/${partidoId}`);
  }

  predecirGanador(localId: number, visitanteId: number): Observable<PrediccionResponse> {
    return this.http.get<PrediccionResponse>(`${this.apiV1}/predicciones`, {
      params: {
        localId,
        visitanteId
      }
    });
  }

  importarPartidos(codigoLiga: string, anyo: string): Observable<ApiMessage> {
    return this.http.get<ApiMessage>(`${this.footballApi}/importar/${encodeURIComponent(codigoLiga)}/${encodeURIComponent(anyo)}`);
  }

  exportarPartidos(codigoLiga: string, anyo: string): Observable<string> {
    return this.http.get(`${this.footballApi}/exportar/${encodeURIComponent(codigoLiga)}/${encodeURIComponent(anyo)}`, {
      responseType: 'text'
    });
  }

  extraerPartidos(collection: HateoasCollection<Partido> | PageResponse<Partido> | Partido[] | null): Partido[] {
    if (!collection) {
      return [];
    }

    if (Array.isArray(collection)) {
      return collection;
    }

    if ('content' in collection) {
      return collection.content;
    }

    const embedded = collection._embedded;

    if (!embedded) {
      return [];
    }

    const primeraLista = Object.values(embedded).find((value): value is Partido[] => Array.isArray(value));
    return primeraLista ?? [];
  }
}
