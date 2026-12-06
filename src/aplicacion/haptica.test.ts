import { afterEach, describe, expect, test, vi } from 'vitest'
import { vibrar, vibrarAlGuardar } from './haptica'

const original = Object.getOwnPropertyDescriptor(navigator, 'vibrate')
afterEach(() => {
  if (original) Object.defineProperty(navigator, 'vibrate', original)
  else delete (navigator as { vibrate?: unknown }).vibrate
  document.body.innerHTML = ''
})

function conVibrate() {
  const vibrate = vi.fn(() => true)
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
  return vibrate
}

describe('vibración', () => {
  test('donde existe navigator.vibrate, la usa con un patrón por momento', () => {
    const vibrate = conVibrate()
    vibrar('toque')
    vibrar('exito')
    expect(vibrate).toHaveBeenNthCalledWith(1, 12)
    expect(vibrate).toHaveBeenNthCalledWith(2, [14, 60, 22])
  })

  test('sin vibrate ni iPhone no hace nada ni falla', () => {
    Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true })
    expect(() => vibrar('aviso')).not.toThrow()
    expect(document.body.children).toHaveLength(0)
  })

  test('pulsar un botón de guardar vibra; otros botones o deshabilitados no', () => {
    const vibrate = conVibrate()
    const quitar = vibrarAlGuardar()
    document.body.innerHTML = '<button id="g">Guardar perfil</button><button id="p">Revisado · Publicar programa</button><button id="o">Filtrar</button><button id="d" disabled>Publicar</button>'
    document.getElementById('o')!.click()
    document.getElementById('d')!.click()
    expect(vibrate).not.toHaveBeenCalled()
    document.getElementById('g')!.click()
    expect(vibrate).toHaveBeenCalledOnce()
    document.getElementById('p')!.click()
    expect(vibrate).toHaveBeenCalledTimes(2)
    quitar()
  })
})
