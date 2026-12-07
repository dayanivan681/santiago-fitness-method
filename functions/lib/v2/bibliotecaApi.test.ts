// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { sqliteD1 } from '../../../pruebas-v2/d1'
import { plan } from '../../../pruebas-v2/fixtures'
import type { Contexto } from '../../../shared/v2/contratos'
import { aplicar } from './datos'
import { leerRango, rutaDeBiblioteca } from './bibliotecaApi'
import type { EntornoV2 } from './seguridad'

const ORIGEN = 'https://santiago-fitness-method.pages.dev/x'
const JPEG = new Uint8Array([255, 216, 255, 224, 0, 16, 74, 70, 73, 70])
const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const GIF = new Uint8Array([71, 73, 70, 56, 57, 97, 1, 0])
const GIF87 = new Uint8Array([71, 73, 70, 56, 55, 97, 1, 0])
// Caja ftyp de un MP4 (bytes 4–7) seguida de relleno: 20 bytes en total.
const MP4 = new Uint8Array([0, 0, 0, 20, 102, 116, 121, 112, 105, 115, 111, 109, 0, 0, 2, 0, 105, 115, 111, 109])

const ctx = (rol: 'coach' | 'cliente'): Contexto => ({
  rol,
  identidad: rol === 'coach' ? 'coach@sfm.invalid' : 'test-a',
  nombre: 'x',
  expiraEn: 0,
  validadoEn: 0,
  entorno: 'local',
  medios: true,
})

function fakeR2() {
  const objetos = new Map<string, { bytes: ArrayBuffer; contentType?: string }>()
  return {
    objetos,
    async put(clave: string, bytes: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }) {
      objetos.set(clave, { bytes, contentType: o?.httpMetadata?.contentType })
    },
    async delete(clave: string) {
      objetos.delete(clave)
    },
    async head(clave: string) {
      const o = objetos.get(clave)
      return o ? { size: o.bytes.byteLength, httpMetadata: { contentType: o.contentType } } : null
    },
    // Como R2: con `range` devuelve sólo el tramo, y lanza si el tramo no cabe
    // (que es lo que daba el 500 de antes).
    async get(clave: string, o2?: { range?: { offset: number; length: number } }) {
      const o = objetos.get(clave)
      if (!o) return null
      const size = o.bytes.byteLength
      const rango = o2?.range
      if (!rango) return { body: o.bytes, size, httpMetadata: { contentType: o.contentType } }
      if (rango.offset >= size || rango.length <= 0 || rango.offset + rango.length > size)
        throw new Error('get: The requested range is not satisfiable (10039)')
      return {
        body: o.bytes.slice(rango.offset, rango.offset + rango.length),
        size,
        range: rango,
        httpMetadata: { contentType: o.contentType },
      }
    },
  }
}

const nuevo = {
  referenciaCatalogo: 'C012',
  nombre: 'Jalón neutro',
  equipo: 'cable',
  movimiento: 'jalon-vertical',
  musculoPrimario: 'espalda',
  musculosSecundarios: ['biceps'],
  tipoCarga: 'pesoMaquina',
  incrementoMinimoLb: 5,
  explicacionCorta: 'Tira hacia el pecho.',
}

let local: ReturnType<typeof sqliteD1>
let r2: ReturnType<typeof fakeR2>
let env: EntornoV2

beforeEach(() => {
  local = sqliteD1()
  r2 = fakeR2()
  env = { ACCESO: local.db, FOTOS: r2 } as unknown as EntornoV2
  local.ejecutar("INSERT INTO clientes(id,nombre,creado_en,actualizado_en) VALUES('test-a','A',1,1)")
})
afterEach(() => local.cerrar())

function pedir(rol: 'coach' | 'cliente', metodo: string, ruta: string, cuerpo?: BodyInit | object) {
  const init: RequestInit = { method: metodo }
  if (cuerpo !== undefined) {
    const crudo = cuerpo instanceof Uint8Array || typeof cuerpo === 'string'
    init.body = crudo ? (cuerpo as BodyInit) : JSON.stringify(cuerpo)
  }
  return rutaDeBiblioteca(new Request(ORIGEN + ruta, init), env, ctx(rol), ruta)
}

async function crear() {
  const r = (await pedir('coach', 'POST', '/biblioteca', nuevo))!
  expect(r.status).toBe(201)
  return ((await r.json()) as { ejercicio: { id: string } }).ejercicio.id
}

describe('rutas de biblioteca', () => {
  it('ignora rutas ajenas', async () => {
    expect(await pedir('coach', 'GET', '/inicio')).toBeNull()
    expect(await pedir('coach', 'GET', '/bibliotecas')).toBeNull()
  })

  it('el coach crea y ambos roles leen sólo los activos', async () => {
    const id = await crear()
    expect(id).toMatch(/^coach-ej-[0-9a-f-]{36}$/)
    for (const rol of ['coach', 'cliente'] as const) {
      const { ejercicios } = (await (await pedir(rol, 'GET', '/biblioteca'))!.json()) as { ejercicios: { id: string; tieneFoto: boolean; referenciaCatalogo: string }[] }
      expect(ejercicios).toHaveLength(1)
      expect(ejercicios[0]).toMatchObject({ id, tieneFoto: false, referenciaCatalogo: 'C012', musculosSecundarios: ['biceps'] })
    }
  })

  it('el cliente no crea, no edita ni sube fotos', async () => {
    const id = await crear()
    expect((await pedir('cliente', 'POST', '/biblioteca', nuevo))!.status).toBe(403)
    expect((await pedir('cliente', 'PATCH', `/biblioteca/${id}`, { nombre: 'Otro' }))!.status).toBe(403)
    expect((await pedir('cliente', 'PUT', `/biblioteca/${id}/foto`, JPEG))!.status).toBe(403)
    expect(r2.objetos.size).toBe(0)
    expect((await pedir('cliente', 'GET', '/biblioteca'))!.status).toBe(200)
  })

  it('valida el cuerpo y las rutas', async () => {
    const id = await crear()
    expect((await pedir('coach', 'POST', '/biblioteca', { ...nuevo, nombre: '' }))!.status).toBe(400)
    expect((await pedir('coach', 'PATCH', `/biblioteca/${id}`, { equipo: 'kettlebell' }))!.status).toBe(400)
    expect((await pedir('coach', 'PATCH', '/biblioteca/press-banca-barra', { nombre: 'x' }))!.status).toBe(404)
    expect((await pedir('coach', 'PATCH', `/biblioteca/coach-ej-${'0'.repeat(8)}-0000-0000-0000-${'0'.repeat(12)}`, { nombre: 'x' }))!.status).toBe(404)
    expect((await pedir('coach', 'DELETE', `/biblioteca/${id}`))!.status).toBe(404)
  })

  it('edita y archiva sin borrar la fila', async () => {
    const id = await crear()
    const editado = (await (await pedir('coach', 'PATCH', `/biblioteca/${id}`, { nombre: 'Jalón agarre neutro', musculosSecundarios: [] }))!.json()) as { ejercicio: { nombre: string; musculosSecundarios: string[]; equipo: string } }
    expect(editado.ejercicio).toMatchObject({ nombre: 'Jalón agarre neutro', musculosSecundarios: [], equipo: 'cable', explicacionCorta: 'Tira hacia el pecho.', referenciaCatalogo: 'C012' })
    await pedir('coach', 'PATCH', `/biblioteca/${id}`, { activo: false })
    const { ejercicios } = (await (await pedir('cliente', 'GET', '/biblioteca'))!.json()) as { ejercicios: unknown[] }
    expect(ejercicios).toEqual([])
    expect(await local.db.prepare('SELECT COUNT(*) n FROM ejercicios_coach').first('n')).toBe(1)
    await pedir('coach', 'PATCH', `/biblioteca/${id}`, { activo: true })
    expect(((await (await pedir('cliente', 'GET', '/biblioteca'))!.json()) as { ejercicios: unknown[] }).ejercicios).toHaveLength(1)
  })
})

describe('caché de la lista con ETag', () => {
  const pedirCon = (etiqueta?: string) =>
    rutaDeBiblioteca(new Request(ORIGEN + '/biblioteca', { headers: etiqueta ? { 'If-None-Match': etiqueta } : {} }), env, ctx('cliente'), '/biblioteca')

  it('responde 304 sin cuerpo si nada cambió, y 200 con otra etiqueta tras crear o archivar', async () => {
    const primera = (await pedirCon())!
    const etiqueta = primera.headers.get('ETag')!
    expect(etiqueta).toMatch(/^"[^"]+"$/)
    const igual = (await pedirCon(etiqueta))!
    expect(igual.status).toBe(304)
    expect(await igual.text()).toBe('')

    const id = await crear()
    const trasCrear = (await pedirCon(etiqueta))!
    expect(trasCrear.status).toBe(200)
    const etiqueta2 = trasCrear.headers.get('ETag')!
    expect(etiqueta2).not.toBe(etiqueta)

    await pedir('coach', 'PATCH', `/biblioteca/${id}`, { activo: false })
    expect((await pedirCon(etiqueta2))!.status).toBe(200)
  })
})

describe('foto del ejercicio', () => {
  it('el coach sube, ambos roles la reciben con caché', async () => {
    const id = await crear()
    const subida = (await pedir('coach', 'PUT', `/biblioteca/${id}/foto`, PNG))!
    expect(subida.status).toBe(200)
    expect(((await subida.json()) as { ejercicio: { tieneFoto: boolean } }).ejercicio.tieneFoto).toBe(true)
    expect(r2.objetos.has(`biblioteca/${id}`)).toBe(true)
    const foto = (await pedir('cliente', 'GET', `/biblioteca/${id}/foto`))!
    expect(foto.status).toBe(200)
    expect(foto.headers.get('Content-Type')).toBe('image/png')
    expect(foto.headers.get('Cache-Control')).toContain('max-age')
  })

  it('rechaza firma inválida y más de 5 MB', async () => {
    const id = await crear()
    expect((await pedir('coach', 'PUT', `/biblioteca/${id}/foto`, GIF))!.status).toBe(400)
    const grande = new Uint8Array(5 * 1024 * 1024 + 1)
    grande.set(JPEG)
    expect((await pedir('coach', 'PUT', `/biblioteca/${id}/foto`, grande))!.status).toBe(413)
    expect(r2.objetos.size).toBe(0)
    expect(((await (await pedir('cliente', 'GET', '/biblioteca'))!.json()) as { ejercicios: { tieneFoto: boolean }[] }).ejercicios[0]!.tieneFoto).toBe(false)
  })

  it('devuelve 404 sin foto o sin ejercicio y 503 sin almacenamiento', async () => {
    const id = await crear()
    expect((await pedir('cliente', 'GET', `/biblioteca/${id}/foto`))!.status).toBe(404)
    expect((await pedir('coach', 'PUT', `/biblioteca/coach-ej-${'a'.repeat(8)}-aaaa-aaaa-aaaa-${'a'.repeat(12)}/foto`, JPEG))!.status).toBe(404)
    env = { ACCESO: local.db } as unknown as EntornoV2
    expect((await pedir('coach', 'PUT', `/biblioteca/${id}/foto`, JPEG))!.status).toBe(503)
  })
})

describe('planes con ejercicios del coach', () => {
  const contexto = ctx('coach')
  const conEjercicio = (ejercicioId: string) => ({
    ...plan,
    dias: plan.dias.map((d, i) => (i === 0 ? { ...d, slots: d.slots.map((s, j) => (j === 0 ? { ...s, ejercicioId } : s)) } : d)),
  })
  const op = (datos: unknown, revision = 0) => ({ opId: crypto.randomUUID(), tipo: 'plan' as const, id: 'programa', datos, revision, eliminado: false })

  it('publica un plan con un ejercicio activo del coach', async () => {
    const id = await crear()
    const r = await aplicar(local.db, 'test-a', contexto, op(conEjercicio(id)))
    expect(r.confirmacion).toBeTruthy()
  })

  it('rechaza ids coach-ej inexistentes y archivados; los del catálogo fijo pasan', async () => {
    await expect(
      aplicar(local.db, 'test-a', contexto, op(conEjercicio(`coach-ej-${'b'.repeat(8)}-bbbb-bbbb-bbbb-${'b'.repeat(12)}`))),
    ).rejects.toMatchObject({ status: 400 })
    const id = await crear()
    await pedir('coach', 'PATCH', `/biblioteca/${id}`, { activo: false })
    await expect(aplicar(local.db, 'test-a', contexto, op(conEjercicio(id)))).rejects.toMatchObject({ status: 400 })
    expect((await aplicar(local.db, 'test-a', contexto, op(plan))).confirmacion).toBeTruthy()
  })
})

describe('animación (GIF) del ejercicio', () => {
  const lista = async () =>
    ((await (await pedir('cliente', 'GET', '/biblioteca'))!.json()) as { ejercicios: { id: string; tieneAnimacion: boolean; tieneFoto: boolean; formatoAnimacion: string }[] }).ejercicios

  it('el coach sube un GIF, ambos roles lo reciben como image/gif y la lista lo marca', async () => {
    const id = await crear()
    const subida = (await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, GIF))!
    expect(subida.status).toBe(200)
    expect(r2.objetos.get(`biblioteca/${id}/animacion`)?.contentType).toBe('image/gif')
    expect((await lista())[0]).toMatchObject({ id, tieneAnimacion: true, tieneFoto: false })
    const gif = (await pedir('cliente', 'GET', `/biblioteca/${id}/animacion`))!
    expect(gif.status).toBe(200)
    expect(gif.headers.get('Content-Type')).toBe('image/gif')
    expect(gif.headers.get('Cache-Control')).toContain('max-age')
    expect(gif.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect((await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, GIF87))!.status).toBe(200)
  })

  it('rechaza un JPEG como animación y un GIF de más de 5 MB', async () => {
    const id = await crear()
    expect((await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, JPEG))!.status).toBe(400)
    const grande = new Uint8Array(5 * 1024 * 1024 + 1)
    grande.set(GIF)
    expect((await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, grande))!.status).toBe(413)
    expect(r2.objetos.size).toBe(0)
    expect((await lista())[0].tieneAnimacion).toBe(false)
  })

  it('el cliente no sube ni borra; el coach borra y la lista deja de marcarla', async () => {
    const id = await crear()
    expect((await pedir('cliente', 'PUT', `/biblioteca/${id}/animacion`, GIF))!.status).toBe(403)
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, GIF)
    expect((await pedir('cliente', 'DELETE', `/biblioteca/${id}/animacion`))!.status).toBe(403)
    expect((await lista())[0].tieneAnimacion).toBe(true)
    const borrado = (await pedir('coach', 'DELETE', `/biblioteca/${id}/animacion`))!
    expect(borrado.status).toBe(200)
    expect(r2.objetos.has(`biblioteca/${id}/animacion`)).toBe(false)
    expect((await lista())[0].tieneAnimacion).toBe(false)
    expect((await pedir('cliente', 'GET', `/biblioteca/${id}/animacion`))!.status).toBe(404)
  })

  it('acepta un MP4: se guarda con su clave, la lista lo marca como mp4 y se sirve como video/mp4', async () => {
    const id = await crear()
    expect((await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, MP4))!.status).toBe(200)
    expect(r2.objetos.get(`biblioteca/${id}/animacion.mp4`)?.contentType).toBe('video/mp4')
    expect((await lista())[0]).toMatchObject({ id, tieneAnimacion: true, formatoAnimacion: 'mp4' })
    const video = (await pedir('cliente', 'GET', `/biblioteca/${id}/animacion`))!
    expect(video.status).toBe(200)
    expect(video.headers.get('Content-Type')).toBe('video/mp4')
    expect(video.headers.get('Accept-Ranges')).toBe('bytes')
  })

  it('rechaza lo que no es GIF ni MP4 con un mensaje claro', async () => {
    const id = await crear()
    const r = (await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, PNG))!
    expect(r.status).toBe(400)
    expect(((await r.json()) as { error: string }).error).toBe('La animación tiene que ser un GIF o un vídeo MP4.')
  })

  it('responde 206 con Content-Range a una petición por rangos (Safari de iOS)', async () => {
    const id = await crear()
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, MP4)
    const r = (await rutaDeBiblioteca(
      new Request(ORIGEN + `/biblioteca/${id}/animacion`, { headers: { Range: 'bytes=0-1' } }),
      env, ctx('cliente'), `/biblioteca/${id}/animacion`,
    ))!
    expect(r.status).toBe(206)
    expect(r.headers.get('Content-Range')).toBe(`bytes 0-1/${MP4.byteLength}`)
    expect(r.headers.get('Content-Length')).toBe('2')
    expect(r.headers.get('Content-Type')).toBe('video/mp4')
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(MP4.slice(0, 2))
  })

  const pedirRango = (id: string, rango: string) =>
    rutaDeBiblioteca(
      new Request(ORIGEN + `/biblioteca/${id}/animacion`, { headers: { Range: rango } }),
      env, ctx('cliente'), `/biblioteca/${id}/animacion`,
    )

  it('responde 416 con Content-Range bytes */tamaño a un rango que empieza fuera del vídeo', async () => {
    const id = await crear()
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, MP4)
    for (const rango of ['bytes=9999999-', `bytes=${MP4.byteLength}-`, 'bytes=-0']) {
      const r = (await pedirRango(id, rango))!
      expect(r.status, rango).toBe(416)
      expect(r.headers.get('Content-Range'), rango).toBe(`bytes */${MP4.byteLength}`)
    }
  })

  it('con varios tramos o un rango ilegible sirve el vídeo entero (200)', async () => {
    const id = await crear()
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, MP4)
    for (const rango of ['bytes=0-1, 4-7', 'bytes=5-2', 'items=0-1', 'bytes=-']) {
      const r = (await pedirRango(id, rango))!
      expect(r.status, rango).toBe(200)
      expect(r.headers.get('Content-Range'), rango).toBeNull()
      expect(new Uint8Array(await r.arrayBuffer()), rango).toEqual(MP4)
    }
  })

  it('recorta el final que se pasa del tamaño y atiende sufijos', async () => {
    const id = await crear()
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, MP4)
    const largo = (await pedirRango(id, 'bytes=16-9999'))!
    expect(largo.status).toBe(206)
    expect(largo.headers.get('Content-Range')).toBe(`bytes 16-19/${MP4.byteLength}`)
    expect(largo.headers.get('Content-Length')).toBe('4')
    const sufijo = (await pedirRango(id, 'bytes=-4'))!
    expect(sufijo.status).toBe(206)
    expect(sufijo.headers.get('Content-Range')).toBe(`bytes 16-19/${MP4.byteLength}`)
    expect(new Uint8Array(await sufijo.arrayBuffer())).toEqual(MP4.slice(16))
  })

  it('un rango sobre una animación que no existe da 404, no 500', async () => {
    const id = await crear()
    expect((await pedirRango(id, 'bytes=0-1'))!.status).toBe(404)
  })

  it('sustituir un GIF por un MP4 borra el GIF de R2, y quitar la animación borra la clave guardada', async () => {
    const id = await crear()
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, GIF)
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, MP4)
    expect([...r2.objetos.keys()].filter((k) => k.includes('/animacion'))).toEqual([`biblioteca/${id}/animacion.mp4`])
    expect((await pedir('coach', 'DELETE', `/biblioteca/${id}/animacion`))!.status).toBe(200)
    expect(r2.objetos.has(`biblioteca/${id}/animacion.mp4`)).toBe(false)
    expect((await lista())[0]).toMatchObject({ tieneAnimacion: false, formatoAnimacion: 'gif' })
  })

  it('cambiar la animación cambia la etiqueta de la lista (ETag)', async () => {
    const id = await crear()
    const antes = (await pedir('cliente', 'GET', '/biblioteca'))!.headers.get('ETag')
    await pedir('coach', 'PUT', `/biblioteca/${id}/animacion`, GIF)
    const despues = (await pedir('cliente', 'GET', '/biblioteca'))!.headers.get('ETag')
    expect(despues).not.toBe(antes)
  })
})

describe('leerRango', () => {
  it('lee un tramo, un tramo abierto y un sufijo', () => {
    expect(leerRango('bytes=0-1', 20)).toEqual({ inicio: 0, fin: 1 })
    expect(leerRango('bytes=5-', 20)).toEqual({ inicio: 5, fin: 19 })
    expect(leerRango('bytes=-30', 20)).toEqual({ inicio: 0, fin: 19 })
  })
  it('marca insatisfacible lo que empieza en o tras el final', () => {
    expect(leerRango('bytes=20-', 20)).toBe('insatisfacible')
    expect(leerRango('bytes=-5', 0)).toBe('insatisfacible')
  })
  it('ignora (null) varios tramos, otras unidades y rangos al revés', () => {
    expect(leerRango('bytes=0-1,3-4', 20)).toBeNull()
    expect(leerRango('items=0-1', 20)).toBeNull()
    expect(leerRango('bytes=9-3', 20)).toBeNull()
    expect(leerRango('bytes=abc', 20)).toBeNull()
  })
})
