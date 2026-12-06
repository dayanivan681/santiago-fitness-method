import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { ResumenSesiones } from './Progreso'
import type { Cambio } from '../../shared/v2/contratos'
import { PRESS_BANCA_15_SMITH } from '../datos/semilla/biblioteca'

it('el coach ve progreso por ejercicio con los valores corregidos y RIR', async () => {
  const cambios: Cambio[] = []
  const agregar = (tipo: Cambio['tipo'], id: string, datos: unknown) => cambios.push({tipo,id,datos,cursor:cambios.length+1,revision:cambios.length+1,eliminado:false,opId:id,actor:'qa'})
  for (let i=0;i<2;i++) {
    agregar('entrenamiento',`e${i}`,{id:`e${i}`,participanteId:'qa',plantillaDiaId:'dia',fecha:`2026-08-${12+i}`,completadaEn:'2026-08-13T12:00:00Z'})
    agregar('serie',`s${i}`,{id:`s${i}`,sesionId:`e${i}`,ejercicioId:PRESS_BANCA_15_SMITH.id,numeroSerie:1,pesoRegistradoLb:180+i*10,repsRealizadas:12,rir:2})
  }
  agregar('serie','s1',{id:'s1',sesionId:'e1',ejercicioId:PRESS_BANCA_15_SMITH.id,numeroSerie:1,pesoRegistradoLb:210,repsRealizadas:10,rir:5})
  render(<ResumenSesiones cambios={cambios} cliente="qa" />)
  await userEvent.click(screen.getByRole('button',{name:'Por ejercicio'}))
  expect(screen.getByRole('heading',{name:/Desde el/})).toHaveTextContent('+30')
  expect(screen.getByRole('status')).toHaveTextContent('210 lb/lado × 10 · RIR 5+')
  await userEvent.click(screen.getByRole('button',{name:/180 lb\/lado.*Peso/}))
  expect(screen.getByRole('status')).toHaveTextContent('180 lb/lado × 12 · RIR 2')
})

it('«Tu recorrido» enseña las 3 últimas sesiones y el resto tras «Ver todo»', async () => {
  const { ListaSesiones } = await import('./Progreso')
  const sesiones = [1, 2, 3, 4, 5].map((d) => ({ id: `e${d}`, participanteId: 'qa', plantillaDiaId: 'dia', fecha: `2026-11-0${d}`, completadaEn: `2026-11-0${d}T12:00:00Z`, prescripcion: { nombre: `Día ${d}`, slots: [] } }))
  render(<ListaSesiones sesiones={sesiones as never} obtenerSeries={async () => []} limite={3} />)
  expect(screen.getByText('Día 5')).toBeInTheDocument()
  expect(screen.getByText('Día 3')).toBeInTheDocument()
  expect(screen.queryByText('Día 2')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Ver todo (5)' }))
  expect(screen.getByText('Día 1')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Ver menos' })).toBeInTheDocument()
})
