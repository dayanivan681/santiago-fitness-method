import type { Sesion } from '../dominio/tipos'
import { fechaDeHoy, fechaDelTelefono } from '../datos/repositorio'
import { lunesDe } from '../../shared/calendario'

/**
 * Sesiones terminadas esta semana, de lunes a hoy en Puerto Rico; no una
 * ventana de siete días. El domingo por la noche siguen contando las del
 * domingo y el lunes empieza de cero, esté donde esté el teléfono.
 */
export function sesionesDeSemana(sesiones: readonly Sesion[], ahora = new Date()): number {
  const hoy = fechaDeHoy(ahora)
  const inicio = lunesDe(hoy)
  return sesiones.filter(s => s.completadaEn && s.fecha >= inicio && s.fecha <= hoy).length
}

/**
 * Fecha de la sesión que se entrena: la de hoy en Puerto Rico.
 *
 * Antes las sesiones llevaban la fecha del teléfono. Si al actualizar la app
 * hay una abierta con esa fecha y ninguna con la de hoy, se sigue en ella
 * hasta terminarla: abrir otra partiría el entrenamiento en dos.
 */
export function fechaDelEntreno(sesiones: readonly Sesion[], ahora = new Date()): string {
  const hoy = fechaDeHoy(ahora)
  const delTelefono = fechaDelTelefono(ahora)
  if (delTelefono === hoy || sesiones.some(s => s.fecha === hoy)) return hoy
  return sesiones.some(s => s.fecha === delTelefono && !s.completadaEn) ? delTelefono : hoy
}
