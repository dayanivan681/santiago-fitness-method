import 'fake-indexeddb/auto'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { sembrar } from '../datos/semilla'
import type { Sesion } from '../dominio/tipos'
import { baseDePrueba, RepositorioPilotoDePrueba as RepositorioLocal } from '../pruebas/base'
import { sembrarParticipante } from '../pruebas/participante'
import { fechaEnPuertoRico, sumarDias } from '../../shared/calendario'
import { ResumenProgresoRd } from './ProgresoRd'

let repo: RepositorioLocal
beforeEach(async () => {
  repo = new RepositorioLocal(baseDePrueba(`progreso-rd-${crypto.randomUUID()}`))
  await sembrar(repo)
  await sembrarParticipante(repo)
})
afterEach(cleanup)

const hace = (dias: number) => sumarDias(fechaEnPuertoRico(), -dias)
const sesion = (fecha: string): Sesion =>
  ({ id: `s-${fecha}`, participanteId: 'p', plantillaDiaId: 'd', fecha, completadaEn: `${fecha}T10:00:00Z` }) as unknown as Sesion

it('el cliente ve cifras en positivo, sin porcentajes de cumplimiento', async () => {
  const hoy = fechaEnPuertoRico()
  const sesiones = [sesion(hoy), sesion(hace(40))]
  render(<ResumenProgresoRd repo={repo} sesiones={sesiones} />)

  const resumen = await screen.findByRole('region', { name: 'Resumen' })
  expect(within(resumen).getByText('sesión este mes')).toBeInTheDocument()
  expect(resumen.textContent).not.toMatch(/%|de tu plan/)
})
