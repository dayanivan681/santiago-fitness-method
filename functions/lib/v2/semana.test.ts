import { describe, expect, it } from 'vitest'
import { inicioDeSemana } from './datos'

// La actividad «esta semana» del panel cuenta desde este lunes; también forma
// parte de la etiqueta (ETag) de la cartera, que cambia al empezar la semana.
describe('inicio de la semana en el servidor', () => {
  it('el domingo a las 9 de la noche de Puerto Rico sigue siendo la misma semana', () => {
    // En UTC ya es lunes 14: antes el conteo volvía a cero con el domingo en curso.
    expect(inicioDeSemana(new Date('2026-12-13T21:00:00-04:00'))).toBe('2026-12-07')
  })
  it('el lunes a las 0:30 de Puerto Rico empieza la semana nueva', () => {
    expect(inicioDeSemana(new Date('2026-12-14T00:30:00-04:00'))).toBe('2026-12-14')
  })
  it('el domingo a las 23:59 aún no ha cambiado', () => {
    expect(inicioDeSemana(new Date('2026-12-13T23:59:00-04:00'))).toBe('2026-12-07')
  })
})
