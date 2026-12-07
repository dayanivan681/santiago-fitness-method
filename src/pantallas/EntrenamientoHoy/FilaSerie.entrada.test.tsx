import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { FilaSerie } from './FilaSerie'
import { BIBLIOTECA_INICIAL } from '../../datos/semilla/biblioteca'
import type { NuevaSerie } from '../../aplicacion/useEntrenamiento'
import { claseDeLongitud } from '../../logica/longitudNumero'

/**
 * QA del 20 de noviembre, fallo 1: lo tecleado iba detrás del valor («5» →
 * «5135» → «51359»), borrarlo dejaba un 0 delante («01080») y se guardaron
 * 51.359 lb/lado sin ningún aviso.
 */
afterEach(cleanup)

const ejercicio = { ...BIBLIOTECA_INICIAL[0], tipoCarga: 'total' as const }
const etiqueta = `serie 1 de ${ejercicio.nombre}`

function montar(pesoSugeridoLb = 135, repMax = 12) {
  const onGuardar = vi.fn<(valores: NuevaSerie) => Promise<void>>().mockResolvedValue(undefined)
  render(
    <FilaSerie
      numeroSerie={1}
      ejercicio={ejercicio}
      repMin={8}
      repMax={repMax}
      pesoSugeridoLb={pesoSugeridoLb}
      conEtiquetas
      onGuardar={onGuardar}
      onCorregir={vi.fn()}
    />,
  )
  return onGuardar
}

const abrirPeso = async () => {
  await userEvent.click(screen.getByRole('button', { name: `Peso de la ${etiqueta}` }))
  return screen.getByRole('textbox', { name: `Peso de la ${etiqueta}` }) as HTMLInputElement
}
/**
 * Pone el cursor al final, como quien toca detrás del número. Antes espera el
 * cuadro en que el campo vuelve a seleccionarse entero (lo hace por iOS): si
 * ese cuadro llegaba entre colocar el cursor y teclear, con la suite cargada,
 * Retroceso borraba todo el número y la prueba fallaba de vez en cuando.
 */
async function cursorAlFinal(campo: HTMLInputElement) {
  await new Promise<void>((listo) => requestAnimationFrame(() => listo()))
  campo.setSelectionRange(campo.value.length, campo.value.length)
}
const guardar = () => userEvent.click(screen.getByRole('button', { name: `Guardar la ${etiqueta}` }))

it('al abrir el peso queda todo seleccionado: lo que se escribe lo sustituye', async () => {
  const onGuardar = montar(135)
  const campo = await abrirPeso()

  expect(campo).toHaveFocus()
  expect(campo.selectionStart).toBe(0)
  expect(campo.selectionEnd).toBe(campo.value.length)

  await userEvent.keyboard('140')
  expect(campo.value).toBe('140')
  await userEvent.tab()
  await guardar()
  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ pesoRegistradoLb: 140 })))
})

it('vaciar el campo no deja un 0 delante y, si se sale vacío, vuelve el valor anterior', async () => {
  montar(135)
  const campo = await abrirPeso()

  await userEvent.clear(campo)
  expect(campo.value).toBe('')
  await userEvent.type(campo, '1080')
  expect(campo.value).toBe('1080')

  await userEvent.clear(campo)
  await userEvent.tab()
  expect(screen.getByRole('button', { name: `Peso de la ${etiqueta}` })).toHaveTextContent('135')
})

it('acepta la coma decimal del teclado en español e ignora letras y una quinta cifra', async () => {
  const onGuardar = montar(10)
  const campo = await abrirPeso()

  await userEvent.keyboard('12,5')
  expect(campo.value).toBe('12,5')
  await userEvent.clear(campo)
  await userEvent.type(campo, '51359a')
  expect(campo.value).toBe('5135')
  await userEvent.clear(campo)
  await userEvent.type(campo, '12,5')
  await userEvent.tab()
  await guardar()
  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ pesoRegistradoLb: 12.5 })))
})

it('más del doble del peso de partida pide confirmación antes de guardar', async () => {
  const onGuardar = montar(135)
  const campo = await abrirPeso()
  await userEvent.keyboard('1350')
  await userEvent.tab()

  await guardar()
  expect(screen.getByRole('alert')).toHaveTextContent('1350 lb es más del doble de 135 lb. ¿Es correcto?')
  expect(onGuardar).not.toHaveBeenCalled()

  await userEvent.click(screen.getByRole('button', { name: 'Sí, guardar' }))
  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ pesoRegistradoLb: 1350 })))
  expect(campo).not.toBeInTheDocument()
})

it('«Corregir» reabre el peso y cambiar el número retira el aviso', async () => {
  const onGuardar = montar(135)
  await abrirPeso()
  await userEvent.keyboard('1350')
  await userEvent.tab()
  await guardar()

  await userEvent.click(screen.getByRole('button', { name: 'Corregir' }))
  const campo = screen.getByRole('textbox', { name: `Peso de la ${etiqueta}` })
  await userEvent.keyboard('140')
  await userEvent.tab()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(campo).not.toBeInTheDocument()
  await guardar()
  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ pesoRegistradoLb: 140 })))
})

it('un peso imposible no se guarda ni con confirmación', async () => {
  const onGuardar = montar(135)
  await abrirPeso()
  await userEvent.keyboard('5135')
  await userEvent.tab()
  await guardar()

  expect(screen.getByRole('alert')).toHaveTextContent('5135 lb parece un error')
  expect(screen.queryByRole('button', { name: 'Sí, guardar' })).toBeNull()
  expect(onGuardar).not.toHaveBeenCalled()
})

it('las reps también se seleccionan al abrirlas y avisan si se salen mucho del rango', async () => {
  const onGuardar = montar(135, 12)
  await userEvent.click(screen.getByRole('button', { name: `Reps de la ${etiqueta}` }))
  const campo = screen.getByRole('textbox', { name: `Reps de la ${etiqueta}` }) as HTMLInputElement
  expect(campo.selectionEnd).toBe(campo.value.length)
  expect(campo).toHaveAttribute('inputmode', 'numeric')

  await userEvent.keyboard('80')
  expect(campo.value).toBe('80')
  await userEvent.keyboard('{Enter}')
  expect(screen.getByRole('alert')).toHaveTextContent('80 reps son muchas más de las previstas')
  expect(onGuardar).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Sí, guardar' }))
  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ repsRealizadas: 80 })))
})

it('con cuatro cifras o más el número se encoge para no pisar los botones − y +', async () => {
  expect(claseDeLongitud(135)).toBe('')
  expect(claseDeLongitud(1080)).toBe(' valor--largo')
  expect(claseDeLongitud(102.5)).toBe(' valor--largo')
  expect(claseDeLongitud('1012,5')).toBe(' valor--muy-largo')

  montar(1080)
  expect(screen.getByRole('button', { name: `Peso de la ${etiqueta}` })).toHaveClass('valor--largo')
  expect(screen.getByRole('button', { name: `Reps de la ${etiqueta}` })).not.toHaveClass('valor--largo')
})

/**
 * Repaso de bugs del 4 de diciembre, bug 1 (visto en producción): borrar las
 * reps cifra a cifra y pulsar Enter guardaba el número intermedio. «10» → «1»
 * → «» → Enter registraba 1 rep, aunque el campo volvía a mostrar 10.
 */
const abrirReps = async () => {
  await userEvent.click(screen.getByRole('button', { name: `Reps de la ${etiqueta}` }))
  return screen.getByRole('textbox', { name: `Reps de la ${etiqueta}` }) as HTMLInputElement
}
async function dejarReps(valor: string) {
  await abrirReps()
  await userEvent.keyboard(valor)
  await userEvent.tab()
}

it('borrar las reps cifra a cifra y pulsar Enter guarda las de antes, no la cifra intermedia', async () => {
  const onGuardar = montar(135, 12)
  await dejarReps('10')

  const campo = await abrirReps()
  await cursorAlFinal(campo)
  await userEvent.keyboard('{Backspace}')
  expect(campo.value).toBe('1')
  await userEvent.keyboard('{Backspace}')
  expect(campo.value).toBe('')
  await userEvent.keyboard('{Enter}')

  await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
  expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ repsRealizadas: 10 }))
})

it('Enter guarda exactamente las reps que muestra el campo', async () => {
  const onGuardar = montar(135, 12)
  await dejarReps('10')

  const campo = await abrirReps()
  await cursorAlFinal(campo)
  await userEvent.keyboard('{Backspace}')
  expect(campo.value).toBe('1')
  await userEvent.keyboard('{Enter}')

  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ repsRealizadas: 1 })))
})

it('el aviso de reps se evalúa con el valor que queda, no con el último tecleado', async () => {
  const onGuardar = montar(135, 12)
  await dejarReps('10')

  // «100» llega a ser el estado (sería un aviso); vaciar el campo de golpe no.
  const campo = await abrirReps()
  await cursorAlFinal(campo)
  await userEvent.keyboard('0')
  expect(campo.value).toBe('100')
  await userEvent.clear(campo)
  await userEvent.keyboard('{Enter}')

  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ repsRealizadas: 10 })))
  expect(screen.queryByRole('alert')).toBeNull()
})

it('vaciar el peso y pulsar Enter devuelve el peso de antes y pasa a las reps', async () => {
  const onGuardar = montar(135, 12)
  const peso = await abrirPeso()
  await cursorAlFinal(peso)
  await userEvent.keyboard('{Backspace}{Backspace}')
  expect(peso.value).toBe('1')
  await userEvent.keyboard('{Backspace}{Enter}')

  expect(screen.getByRole('button', { name: `Peso de la ${etiqueta}` })).toHaveTextContent('135')
  expect(screen.getByRole('textbox', { name: `Reps de la ${etiqueta}` })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ pesoRegistradoLb: 135 })))
})
