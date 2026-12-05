import { expect, it } from 'vitest'
import { ServicioSuscripciones } from './servicioSuscripciones'

it('en la demo, cada persona tiene un estado de ejemplo: 1 al día, 2 en gracia, 3 sin pagar', async () => {
  const { suscripciones } = await new ServicioSuscripciones(true).listar(['demo-persona-1', 'demo-persona-2', 'demo-persona-3'])
  expect(suscripciones.map((s) => s.acceso.estado)).toEqual(['activa', 'gracia', 'sin_suscripcion'])
})

/**
 * Los clientes creados en la demo llevan un UUID. Si acababa en 0, el índice
 * salía -1, el resumen no traía `acceso` y la lista del coach se iba a la
 * pantalla de error (fallo intermitente de RecorridosDemo.test.tsx).
 */
it('en la demo, un cliente cuyo id acaba en 0 o sin cifras también tiene estado', async () => {
  const ids = ['demo-practica-5b0c2d1e-0000-4000-8000-0b1c2d3e4f50', 'demo-practica-x0', 'demo-practica-abc']
  const { suscripciones } = await new ServicioSuscripciones(true).listar(ids)
  for (const s of suscripciones) expect(s.acceso?.estado, s.clienteId).toBeTruthy()
})
