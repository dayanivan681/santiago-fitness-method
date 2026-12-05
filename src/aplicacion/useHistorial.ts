/**
 * Historial por ejercicio.
 * Guía del proyecto §16 (cada variante el suyo), §18 (fecha, series, peso,
 * reps, RIR, descanso, mejor referencia y última sesión) y §19 (nada se pierde).
 */

import { ejercicioMasReciente, ejercicioPrincipal } from '../logica/progresoGrafica'
import { useMemoria, type Memoria } from './memoria'
import { useLiveQuery } from '../nube/eventos'
import { derivarReferencias, type SerieConFecha } from '../datos/referencias'
import type { Repositorio } from '../datos/repositorio'
import { rangoDeEjercicio } from '../logica/plantilla'
import {
  aplicarCorreccion,
  deshacerCorreccion,
  puedeDeshacerse,
  type ValoresCorregidos,
} from '../logica/correccion'
import type { Ejercicio, ReferenciasEjercicio, SerieRegistrada } from '../dominio/tipos'

export interface SesionDelHistorial {
  readonly fecha: string
  /** Qué día del método se entrenó: "Upper A", "Lower B"… */
  readonly dia?: string
  readonly series: readonly SerieConFecha[]
  /** Sin cerrar: se quedó a medias o se olvidó terminarla. */
  readonly sinTerminar: boolean
}

export interface DatosHistorial {
  /** Sólo los ejercicios que ya se han entrenado; el resto no tiene nada que contar. */
  readonly entrenados: readonly Ejercicio[]
  readonly ejercicio?: Ejercicio
  readonly referencias?: ReferenciasEjercicio
  /** Sesiones de más reciente a más antigua (§19: el historial se acumula). */
  readonly sesiones: readonly SesionDelHistorial[]
}

/**
 * `memoriaEjercicio` conserva el filtro al salir y volver a Historial.
 * `abrirEn` decide el ejercicio sin elección: el último entrenado (Historial)
 * o el principal que más ha progresado (resumen de Progreso, como el boceto).
 */
export function useHistorial(
  repositorio: Repositorio,
  memoriaEjercicio?: Memoria<string | null>,
  abrirEn: 'reciente' | 'principal' = 'reciente',
) {
  const propia = useMemoria<string | null>(null)
  const { valor: ejercicioIdElegido, recordar: elegirEjercicio } = memoriaEjercicio ?? propia

  const datos = useLiveQuery(async (): Promise<DatosHistorial> => {
    const participante = await repositorio.participanteActual()
    if (!participante) return { entrenados: [], sesiones: [] }

    const [ids, ejercicios, plantillas] = await Promise.all([
      repositorio.idsDeEjerciciosConHistorial(participante.id),
      repositorio.listarEjercicios(),
      repositorio.listarPlantillas(participante.id),
    ])

    const entrenados = ejercicios
      .filter((ejercicio) => ids.includes(ejercicio.id))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

    // Sin elección, se abre en el último ejercicio entrenado; los chips siguen en orden alfabético.
    const todo = ejercicioIdElegido ? undefined : await repositorio.historialDeEjercicios(participante.id, ids)
    const recienteId = todo
      ? (abrirEn === 'principal' ? ejercicioPrincipal(plantillas, todo, new Map(ejercicios.map((e) => [e.id, e]))) : undefined) ??
        ejercicioMasReciente([...todo.values()].flat())
      : undefined
    const ejercicio =
      entrenados.find((e) => e.id === (ejercicioIdElegido ?? recienteId)) ?? entrenados[0]
    if (!ejercicio) return { entrenados, sesiones: [] }

    const historial = await repositorio.historialDeEjercicio(participante.id, ejercicio.id)
    const rango = rangoDeEjercicio(plantillas, ejercicio.id)
    const sesiones = await repositorio.listarSesiones(participante.id)
    const cerradas = new Set(
      sesiones.filter((s) => s.completadaEn).map((s) => s.fecha),
    )
    // Con qué día del método se corresponde cada fecha. Sin esto el historial
    // dice cuánto se levantó pero no en qué entrenamiento.
    const diaPorFecha = new Map(
      sesiones.map((sesion) => [
        sesion.fecha,
        plantillas.find((plantilla) => plantilla.id === sesion.plantillaDiaId)?.nombre,
      ]),
    )

    return {
      entrenados,
      ejercicio,
      referencias: derivarReferencias(ejercicio.id, historial, ejercicio, rango),
      sesiones: agruparPorFecha(historial, cerradas, diaPorFecha),
    }
  }, [repositorio, ejercicioIdElegido, abrirEn])

  /**
   * Corregir una serie de una sesión ya cerrada.
   *
   * Usa exactamente la misma regla auditada que el entrenamiento de hoy: el
   * valor anterior se apila, no desaparece (§19). Un número mal apuntado se
   * descubre a menudo días después, y hasta ahora sólo se podía arreglar el
   * mismo día.
   */
  async function corregirSerie(
    serie: SerieRegistrada,
    valores: ValoresCorregidos,
  ): Promise<void> {
    await repositorio.corregirSerie(aplicarCorreccion(serie, valores))
  }

  async function deshacerUltimaCorreccion(serie: SerieRegistrada): Promise<void> {
    if (!puedeDeshacerse(serie)) return
    await repositorio.corregirSerie(deshacerCorreccion(serie))
  }

  return {
    datos,
    cargando: datos === undefined,
    elegirEjercicio,
    corregirSerie,
    deshacerUltimaCorreccion,
  }
}

/** §18: el historial se lee por sesiones, de la más reciente hacia atrás. */
function agruparPorFecha(
  historial: readonly SerieConFecha[],
  cerradas: ReadonlySet<string>,
  diaPorFecha: ReadonlyMap<string, string | undefined>,
): SesionDelHistorial[] {
  const porFecha = historial.reduce((mapa, serie) => {
    const previas = mapa.get(serie.fecha) ?? []
    return new Map(mapa).set(serie.fecha, [...previas, serie])
  }, new Map<string, SerieConFecha[]>())

  return [...porFecha.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([fecha, series]) => ({
      fecha,
      dia: diaPorFecha.get(fecha),
      series: [...series].sort((a, b) => a.numeroSerie - b.numeroSerie),
      sinTerminar: !cerradas.has(fecha),
    }))
}
