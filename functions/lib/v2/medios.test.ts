import { describe, expect, it } from 'vitest'
import { esMp4, leerAnimacionValidada } from './medios'

/** Caja ftyp con `principal` y `compatibles`, más 8 bytes de relleno detrás. */
function ftyp(principal: string, compatibles: readonly string[]): Uint8Array<ArrayBuffer> {
  const tamano = 16 + 4 * compatibles.length
  const b = new Uint8Array(tamano + 8)
  new DataView(b.buffer).setUint32(0, tamano)
  const escribir = (texto: string, en: number) => [...texto].forEach((c, i) => (b[en + i] = c.charCodeAt(0)))
  escribir('ftyp', 4)
  escribir(principal, 8)
  compatibles.forEach((m, i) => escribir(m, 16 + 4 * i))
  return b
}

// Primeros 40 bytes de las tres animaciones MP4 que el coach subió a producción
// el 20 de noviembre (sfm-assets/subida-mp4-2026-11-20): las tres son iguales aquí.
const MP4_DE_PRODUCCION = new Uint8Array([
  0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00,
  0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32, 0x61, 0x76, 0x63, 0x31, 0x6d, 0x70, 0x34, 0x31,
  0x00, 0x00, 0x09, 0xd5, 0x6d, 0x6f, 0x6f, 0x76,
])

describe('esMp4', () => {
  it('acepta las animaciones MP4 que ya están en producción', () => {
    expect(esMp4(MP4_DE_PRODUCCION)).toBe(true)
  })

  it.each(['isom', 'iso2', 'iso6', 'mp41', 'mp42', 'avc1', 'dash', 'M4V '])('acepta la marca principal %j', (marca) => {
    expect(esMp4(ftyp(marca, []))).toBe(true)
  })

  it('acepta una marca principal desconocida si declara una de MP4 compatible', () => {
    expect(esMp4(ftyp('XAVC', ['XAVC', 'mp42', 'iso2']))).toBe(true)
  })

  it.each([
    ['MOV de iPhone', 'qt  ', ['qt  ']],
    ['HEIC', 'heic', ['mif1', 'heic']],
    ['AVIF', 'avif', ['avif', 'mif1', 'miaf']],
    ['3GP', '3gp4', ['isom', '3gp4']],
    ['3G2', '3g2a', ['3g2a']],
  ] as const)('rechaza %s', (_, principal, compatibles) => {
    expect(esMp4(ftyp(principal, compatibles))).toBe(false)
  })

  it('rechaza un ftyp sin ninguna marca de MP4 y lo que no tiene ftyp', () => {
    expect(esMp4(ftyp('abcd', ['efgh']))).toBe(false)
    expect(esMp4(new Uint8Array([0, 0, 0, 8, 0x6d, 0x6f, 0x6f, 0x76, 0, 0, 0, 0]))).toBe(false)
    expect(esMp4(new Uint8Array([0, 0, 0, 8, 0x66, 0x74, 0x79, 0x70]))).toBe(false)
  })

  it('no lee marcas compatibles más allá del tamaño de la caja', () => {
    const b = ftyp('abcd', [])
    // «mp42» justo detrás de la caja (en el relleno) no cuenta.
    ;[...'mp42'].forEach((c, i) => (b[16 + i] = c.charCodeAt(0)))
    expect(esMp4(b)).toBe(false)
  })
})

describe('leerAnimacionValidada', () => {
  const subir = (bytes: Uint8Array) => leerAnimacionValidada(new Request('https://x.invalid', { method: 'PUT', body: bytes as BodyInit }))

  it('guarda como video/mp4 un MP4 de producción', async () => {
    expect((await subir(MP4_DE_PRODUCCION)).mime).toBe('video/mp4')
  })

  it('rechaza un MOV con el mensaje de siempre', async () => {
    await expect(subir(ftyp('qt  ', ['qt  ']))).rejects.toThrow('La animación tiene que ser un GIF o un vídeo MP4.')
  })
})
