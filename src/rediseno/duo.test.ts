import { describe, test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * El iPhone Duo, comprobado sobre la hoja de estilos.
 *
 * jsdom no maqueta, así que no se puede medir dónde cae un botón; sí se puede
 * exigir lo que pidió el dueño: que estas reglas no toquen ningún iPhone
 * normal (ni un píxel en 390×844) y que cada postura del Duo tenga la suya.
 */
const CSS = readFileSync(resolve(process.cwd(), 'src/rediseno/rediseno.css'), 'utf8')
const SECCION = CSS.slice(CSS.indexOf('iPhone Duo y pantallas')).replace(/\/\*[\s\S]*?\*\//g, '')

/** Bloques de primer nivel de la sección: su cabecera (lo que va antes de `{`). */
function bloquesDePrimerNivel(css: string): string[] {
  const cabeceras: string[] = []
  let profundidad = 0
  let inicio = css.indexOf('*/') + 2
  for (let i = inicio; i < css.length; i++) {
    if (css[i] === '{') {
      if (profundidad === 0) cabeceras.push(css.slice(inicio, i).trim())
      profundidad++
    } else if (css[i] === '}') {
      profundidad--
      if (profundidad === 0) inicio = i + 1
    }
  }
  return cabeceras
}

const CONSULTAS = bloquesDePrimerNivel(SECCION)

/** Evalúa `@media (min-width: Npx) and (max-height: Npx)…` para un tamaño dado. */
function aplica(consulta: string, ancho: number, alto: number): boolean {
  return [...consulta.matchAll(/\((min|max)-(width|height):\s*(\d+)px\)/g)].every(([, limite, eje, valor]) => {
    const medida = eje === 'width' ? ancho : alto
    return limite === 'min' ? medida >= Number(valor) : medida <= Number(valor)
  })
}

const IPHONES: ReadonlyArray<readonly [number, number]> = [
  [320, 568], [375, 667], [375, 812], [390, 844], [393, 852], [402, 874],
  [414, 896], [428, 926], [430, 932], [440, 956],
]

describe('iPhone Duo', () => {
  test('la sección son sólo consultas de tamaño: nada se aplica siempre', () => {
    expect(CONSULTAS.length).toBe(3)
    for (const consulta of CONSULTAS) {
      expect(consulta).toMatch(/^@media \(min-width: \d+px\)/)
      expect(consulta).toContain('(max-width: 959px)')
      expect(consulta).toContain('(min-height: 500px)')
    }
  })

  test('ningún iPhone normal cambia, ni en vertical ni en horizontal', () => {
    for (const [ancho, alto] of IPHONES) {
      for (const consulta of CONSULTAS) {
        expect(aplica(consulta, ancho, alto), `${ancho}×${alto} · ${consulta}`).toBe(false)
        expect(aplica(consulta, alto, ancho), `${alto}×${ancho} · ${consulta}`).toBe(false)
      }
    }
  })

  test('el portátil del coach (desde 960 px) tampoco cambia', () => {
    for (const [ancho, alto] of [[960, 600], [1280, 720], [1366, 650], [1440, 900]] as const) {
      expect(CONSULTAS.some((c) => aplica(c, ancho, alto)), `${ancho}×${alto}`).toBe(false)
    }
  })

  test('cada postura del Duo tiene su distribución', () => {
    const [ancha, anchaYBaja, apaisada] = CONSULTAS
    const posturas = (ancho: number, alto: number) =>
      [ancha, anchaYBaja, apaisada].map((c) => aplica(c, ancho, alto))

    // Cerrado (pantalla exterior): columna y compacta, para que el botón quepa.
    expect(posturas(466, 678)).toEqual([true, true, false])
    // Abierto en vertical: sólo la columna de contenido.
    expect(posturas(669, 951)).toEqual([true, false, false])
    // Abierto en horizontal: dos columnas.
    expect(posturas(951, 669)).toEqual([true, true, true])
  })

  test('las cuentas de alto descuentan las zonas seguras', () => {
    for (const regla of SECCION.match(/calc\(100dvh[^;]*;/g) ?? []) {
      expect(regla).toContain('env(safe-area-inset-top)')
      expect(regla).toContain('env(safe-area-inset-bottom)')
    }
  })
})
