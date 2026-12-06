import { describe, test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * El iPhone Duo, comprobado sobre la hoja de estilos.
 *
 * jsdom no maqueta, así que no se puede medir dónde cae un botón; sí se puede
 * exigir lo que pidió el dueño: que estas reglas no toquen el iPhone normal
 * (ni un píxel en 390×844, tampoco en Safari) y que cada postura del Duo, con
 * los tamaños medidos en el simulador, reciba la suya.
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
      if (profundidad === 0) cabeceras.push(css.slice(inicio, i).replace(/\s+/g, ' ').trim())
      profundidad++
    } else if (css[i] === '}') {
      profundidad--
      if (profundidad === 0) inicio = i + 1
    }
  }
  return cabeceras
}

const CONSULTAS = bloquesDePrimerNivel(SECCION)
const [ANCHA, BAJA, APAISADA, MUY_BAJA, ESTRECHA] = CONSULTAS

/** Las partes de una lista de consultas: `@media A, B` aplica si aplica A o B. */
const partes = (consulta: string) => consulta.replace(/^@media /, '').split(',').map((p) => p.trim())

/** Evalúa `(min-width: Npx) and (max-height: Npx)…` para un tamaño dado. */
function aplica(consulta: string, ancho: number, alto: number): boolean {
  return partes(consulta).some((parte) =>
    [...parte.matchAll(/\((min|max)-(width|height):\s*(\d+)px\)/g)].every(([, limite, eje, valor]) => {
      const medida = eje === 'width' ? ancho : alto
      return limite === 'min' ? medida >= Number(valor) : medida <= Number(valor)
    }),
  )
}

const queAplica = (ancho: number, alto: number) => {
  const nombres = ['ancha', 'baja', 'apaisada', 'muy baja', 'estrecha'] as const
  return nombres.filter((_, i) => aplica(CONSULTAS[i], ancho, alto))
}

/** iPhones de 390 pt o más: los «normales», que no pueden cambiar. */
const ANCHOS_NORMALES = [390, 393, 402, 414, 428, 430, 440]

describe('iPhone Duo', () => {
  test('la sección son cinco consultas de tamaño: nada se aplica siempre', () => {
    expect(CONSULTAS).toHaveLength(5)
    for (const consulta of CONSULTAS) {
      expect(consulta).toMatch(/^@media \(/)
      for (const parte of partes(consulta)) {
        // O estrecha y baja (hasta 389 × 700), o el Duo abierto (441–959, desde 500 de alto).
        const estrecha = parte.includes('(max-width: 389px)') && parte.includes('(max-height: 700px)')
        const abierto = parte.includes('(max-width: 959px)') && parte.includes('(min-height: 500px)')
          && Number(/\(min-width: (\d+)px\)/.exec(parte)?.[1]) >= 441
        expect(estrecha || abierto, parte).toBe(true)
      }
    }
  })

  test('ningún iPhone de 390 o más cambia: instalado, en Safari ni en horizontal', () => {
    for (const ancho of ANCHOS_NORMALES) {
      for (let alto = 480; alto <= 960; alto += 4) {
        expect(queAplica(ancho, alto), `${ancho}×${alto}`).toEqual([])
      }
      // En horizontal ninguno pasa de 440 de alto.
      for (const largo of [844, 852, 874, 896, 926, 932, 956]) {
        expect(queAplica(largo, ancho), `${largo}×${ancho}`).toEqual([])
      }
    }
  })

  test('el portátil del coach (desde 960 px) tampoco cambia', () => {
    for (const [ancho, alto] of [[960, 600], [1280, 720], [1366, 650], [1440, 900]] as const) {
      expect(queAplica(ancho, alto), `${ancho}×${alto}`).toEqual([])
    }
  })

  test('cada postura del Duo, con lo que mide el simulador, recibe su distribución', () => {
    // Cerrado: Safari y la hora ocupan una columna de 84 pt; quedan 382 de ancho.
    expect(queAplica(382, 580)).toEqual(['baja', 'muy baja', 'estrecha'])
    expect(queAplica(382, 640)).toEqual(['baja', 'muy baja', 'estrecha'])
    // Abierto en vertical: columna de contenido.
    expect(queAplica(669, 951)).toEqual(['ancha'])
    expect(queAplica(669, 871)).toEqual(['ancha'])
    // Abierto en horizontal: dos columnas; con Safari (537 de alto), además más bajo.
    expect(queAplica(951, 669)).toEqual(['ancha', 'baja', 'apaisada'])
    expect(queAplica(867, 669)).toEqual(['ancha', 'baja', 'apaisada'])
    expect(queAplica(951, 537)).toEqual(['ancha', 'baja', 'apaisada', 'muy baja'])
  })

  test('el iPhone SE y el mini reciben el diseño compacto sólo cuando son bajos', () => {
    expect(queAplica(375, 667)).toEqual(['baja', 'muy baja', 'estrecha'])
    expect(queAplica(375, 548)).toEqual(['baja', 'muy baja', 'estrecha'])
    expect(queAplica(375, 812)).toEqual([])
  })

  test('el compacto de Hoy y de Entrenar es el mismo bloque para el Duo cerrado y el abierto', () => {
    expect(BAJA).toContain('(max-width: 389px) and (max-height: 700px)')
    expect(ESTRECHA).toBe('@media (max-width: 389px) and (max-height: 700px)')
    expect(MUY_BAJA).toContain('(max-height: 600px)')
    expect(APAISADA).toContain('(min-width: 800px)')
    expect(ANCHA).toContain('(min-width: 441px)')
  })

  test('las cuentas de alto descuentan las zonas seguras', () => {
    for (const regla of SECCION.match(/calc\(100dvh[^;]*;/g) ?? []) {
      expect(regla).toContain('env(safe-area-inset-top)')
      expect(regla).toContain('env(safe-area-inset-bottom)')
    }
  })
})
