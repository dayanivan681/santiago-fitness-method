import { describe, test, expect } from 'vitest'
import { fechaDelEntreno, sesionesDeSemana } from './semana'
import type { Sesion } from '../dominio/tipos'
import { enZona } from '../pruebas/zonaHoraria'

function sesion(fecha: string, completada = true): Sesion {
  return { id: fecha, fecha, participanteId: 'persona', plantillaDiaId: 'dia',
    ...(completada ? { completadaEn: `${fecha}T23:00:00Z` } : {}) }
}

// Lunes 12 y domingo 18 de octubre de 2026; el 19 ya es la semana siguiente.
const SESIONES = [sesion('2026-10-11'), sesion('2026-10-12'), sesion('2026-10-18'),
  sesion('2026-10-15', false), sesion('2026-10-19')]

describe('sesiones de la semana en Puerto Rico', () => {
  test('el domingo a las 9 de la noche siguen contando las del domingo', () => {
    // En UTC ya es lunes: con la semana en UTC el conteo volvía a cero.
    expect(sesionesDeSemana(SESIONES, new Date('2026-10-18T21:00:00-04:00'))).toBe(2)
  })
  test('el lunes a las 0:30 la semana empieza de cero', () => {
    expect(sesionesDeSemana(SESIONES, new Date('2026-10-19T00:30:00-04:00'))).toBe(1)
  })
  test('un teléfono en Madrid o en California cuenta la semana de Puerto Rico', () => {
    // Lunes a las 2 en Madrid: en Puerto Rico aún es domingo.
    enZona('Europe/Madrid', () =>
      expect(sesionesDeSemana(SESIONES, new Date('2026-10-19T02:00:00+02:00'))).toBe(2))
    // Domingo a las 21:30 en California: en Puerto Rico ya es lunes.
    enZona('America/Los_Angeles', () =>
      expect(sesionesDeSemana(SESIONES, new Date('2026-10-18T21:30:00-07:00'))).toBe(1))
  })
  test('cruza mes y año', () => {
    expect(sesionesDeSemana([sesion('2025-12-28'), sesion('2025-12-29'), sesion('2026-01-01')],
      new Date('2026-01-01T23:59:00-04:00'))).toBe(2)
    expect(sesionesDeSemana([], new Date('2026-01-01T12:00:00-04:00'))).toBe(0)
  })
})

describe('fecha de la sesión que se entrena', () => {
  // Martes 8 a la 1 de la madrugada en Madrid: lunes 7 a las 8 de la noche en Puerto Rico.
  const ahora = new Date('2026-12-08T01:00:00+01:00')

  test('es la de hoy en Puerto Rico', () => {
    enZona('America/Puerto_Rico', () => expect(fechaDelEntreno([], ahora)).toBe('2026-12-07'))
    enZona('Europe/Madrid', () => expect(fechaDelEntreno([], ahora)).toBe('2026-12-07'))
  })
  test('una sesión abierta con la fecha del teléfono se sigue hasta terminarla', () => {
    enZona('Europe/Madrid', () => {
      expect(fechaDelEntreno([sesion('2026-12-08', false)], ahora)).toBe('2026-12-08')
      // Terminada, o con otra ya empezada hoy en Puerto Rico, manda Puerto Rico.
      expect(fechaDelEntreno([sesion('2026-12-08')], ahora)).toBe('2026-12-07')
      expect(fechaDelEntreno([sesion('2026-12-08', false), sesion('2026-12-07', false)], ahora)).toBe('2026-12-07')
    })
  })
})
