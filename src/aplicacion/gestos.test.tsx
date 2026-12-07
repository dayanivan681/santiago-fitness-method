import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { useRef } from 'react'
import { useArrastrarParaCerrar, useDeslizarHorizontal, useVolverDesdeElBorde } from './gestos'
import { conTransicion, direccionEntre } from './transiciones'

vi.mock('./instalacion', () => ({ enPantallaCompleta: () => true }))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** jsdom no tiene `Touch`: basta un evento con las listas que leen los gestos. */
function tocar(el: Element, tipo: string, x: number, y: number) {
  const evento = new Event(tipo, { bubbles: true, cancelable: true })
  const punto = [{ clientX: x, clientY: y }]
  Object.assign(evento, { touches: tipo === 'touchend' ? [] : punto, changedTouches: punto })
  el.dispatchEvent(evento)
}

function Hoja({ cerrar }: { cerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useArrastrarParaCerrar(ref, cerrar)
  return <div ref={ref} data-testid="hoja" style={{ height: 600 }} />
}

function Zona(props: { anterior: () => void; siguiente: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useDeslizarHorizontal(ref, props)
  return <div ref={ref} data-testid="zona" />
}

describe('transiciones', () => {
  test('la dirección sale de la profundidad de la ruta', () => {
    expect(direccionEntre('/demo/cliente', '/demo/cliente/entrenar')).toBe('adelante')
    expect(direccionEntre('/demo/cliente/entrenar', '/demo/cliente')).toBe('atras')
    expect(direccionEntre('/demo/cliente/progreso', '/demo/cliente/biblioteca')).toBe('lateral')
    // Hoy está un nivel por encima de las otras pestañas, pero sigue siendo un cambio de pestaña.
    expect(direccionEntre('/demo/cliente', '/demo/cliente/progreso')).toBe('lateral')
    expect(direccionEntre('/', '/biblioteca')).toBe('lateral')
    expect(direccionEntre('/admin', '/admin/clientes')).toBe('lateral')
    expect(direccionEntre('/admin/clientes', '/admin/clientes/ana')).toBe('adelante')
  })
  test('sin View Transitions el cambio se aplica al momento', () => {
    const actualizar = vi.fn()
    conTransicion('adelante', actualizar)
    expect(actualizar).toHaveBeenCalledOnce()
  })

  /**
   * Imita `document.startViewTransition`: llama a la actualización en una
   * microtarea y deja en manos de la prueba cuándo se resuelve `ready` y
   * cuándo termina. Empezar otra salta la anterior, como el navegador.
   */
  function navegadorConTransiciones() {
    const vivas: { saltar: () => void; terminar: () => void }[] = []
    const inicio = vi.fn((actualizar: () => void) => {
      vivas.at(-1)?.saltar()
      let terminar!: () => void
      let rechazarListo!: (e: unknown) => void
      const ready = new Promise<void>((_, rechazar) => (rechazarListo = rechazar))
      const updateCallbackDone = Promise.resolve().then(actualizar)
      const finished = new Promise<void>((resolver) => (terminar = resolver))
      vivas.push({
        saltar: () => {
          rechazarListo(new DOMException('Transition was skipped', 'AbortError'))
          terminar()
        },
        terminar,
      })
      return { ready, updateCallbackDone, finished }
    })
    Object.defineProperty(document, 'startViewTransition', { value: inicio, configurable: true })
    return { inicio, vivas }
  }
  const microtareas = () => new Promise((listo) => setTimeout(listo, 0))

  test('una transición saltada no deja un rechazo sin capturar', async () => {
    const sinCapturar: unknown[] = []
    const anotar = (e: unknown) => sinCapturar.push(e)
    process.on('unhandledRejection', anotar)
    const { vivas } = navegadorConTransiciones()
    try {
      conTransicion('adelante', vi.fn())
      vivas[0].saltar()
      await microtareas()
      await microtareas()
      expect(sinCapturar).toEqual([])
    } finally {
      process.off('unhandledRejection', anotar)
      delete (document as { startViewTransition?: unknown }).startViewTransition
      delete document.documentElement.dataset.transicion
    }
  })

  test('al saltar una transición, la nueva conserva su dirección hasta terminar', async () => {
    const { inicio, vivas } = navegadorConTransiciones()
    try {
      conTransicion('adelante', vi.fn())
      conTransicion('atras', vi.fn())
      expect(inicio).toHaveBeenCalledTimes(2)
      await microtareas()
      // La primera ya terminó (saltada), pero la segunda sigue animando hacia atrás.
      expect(document.documentElement.dataset.transicion).toBe('atras')
      vivas[1].terminar()
      await microtareas()
      expect(document.documentElement.dataset.transicion).toBeUndefined()
    } finally {
      delete (document as { startViewTransition?: unknown }).startViewTransition
      delete document.documentElement.dataset.transicion
    }
  })
})

describe('arrastrar una hoja hacia abajo', () => {
  test('lo bastante lejos, se cierra', () => {
    vi.useFakeTimers()
    const cerrar = vi.fn()
    const { getByTestId } = render(<Hoja cerrar={cerrar} />)
    const hoja = getByTestId('hoja')
    tocar(hoja, 'touchstart', 100, 100)
    tocar(hoja, 'touchmove', 100, 140)
    tocar(hoja, 'touchmove', 100, 320)
    expect(hoja.style.transform).toBe('translateY(220px)')
    tocar(hoja, 'touchend', 100, 320)
    vi.runAllTimers()
    expect(cerrar).toHaveBeenCalledOnce()
  })
  test('un poco, vuelve a su sitio', () => {
    const cerrar = vi.fn()
    const { getByTestId } = render(<Hoja cerrar={cerrar} />)
    const hoja = getByTestId('hoja')
    tocar(hoja, 'touchstart', 100, 100)
    tocar(hoja, 'touchmove', 100, 130)
    // Lento: sin velocidad suficiente para cerrar.
    tocar(hoja, 'touchend', 100, 130)
    expect(hoja.style.transform).toBe('')
    expect(cerrar).not.toHaveBeenCalled()
  })
  test('hacia arriba es scroll, no cierre', () => {
    const cerrar = vi.fn()
    const { getByTestId } = render(<Hoja cerrar={cerrar} />)
    const hoja = getByTestId('hoja')
    tocar(hoja, 'touchstart', 100, 300)
    tocar(hoja, 'touchmove', 100, 100)
    tocar(hoja, 'touchend', 100, 100)
    expect(hoja.style.transform).toBe('')
    expect(cerrar).not.toHaveBeenCalled()
  })
})

describe('deslizar en horizontal', () => {
  test('a la izquierda va al siguiente y a la derecha al anterior', () => {
    const anterior = vi.fn()
    const siguiente = vi.fn()
    const { getByTestId } = render(<Zona anterior={anterior} siguiente={siguiente} />)
    const zona = getByTestId('zona')
    tocar(zona, 'touchstart', 300, 200)
    tocar(zona, 'touchend', 150, 210)
    expect(siguiente).toHaveBeenCalledOnce()
    tocar(zona, 'touchstart', 100, 200)
    tocar(zona, 'touchend', 260, 195)
    expect(anterior).toHaveBeenCalledOnce()
  })
  test('un gesto vertical o corto no cambia de ejercicio', () => {
    const anterior = vi.fn()
    const siguiente = vi.fn()
    const { getByTestId } = render(<Zona anterior={anterior} siguiente={siguiente} />)
    const zona = getByTestId('zona')
    tocar(zona, 'touchstart', 300, 100)
    tocar(zona, 'touchend', 220, 400)
    tocar(zona, 'touchstart', 300, 100)
    tocar(zona, 'touchend', 260, 100)
    expect(siguiente).not.toHaveBeenCalled()
    expect(anterior).not.toHaveBeenCalled()
  })
})

function ConBorde({ volver }: { volver: () => void }) {
  useVolverDesdeElBorde(volver)
  return <button type="button" data-testid="pegado">Hoy</button>
}

describe('volver desde el borde', () => {
  test('no escucha el scroll de todo el documento', () => {
    const espia = vi.spyOn(document, 'addEventListener')
    render(<ConBorde volver={vi.fn()} />)
    expect(espia.mock.calls.filter(([tipo]) => tipo.startsWith('touch'))).toEqual([])
    espia.mockRestore()
  })
  test('deslizar desde la franja del borde vuelve atrás', () => {
    const volver = vi.fn()
    render(<ConBorde volver={volver} />)
    const zona = document.querySelector('.volver-borde-zona')!
    tocar(zona, 'touchstart', 6, 300)
    tocar(zona, 'touchmove', 40, 305)
    tocar(zona, 'touchmove', 140, 310)
    tocar(zona, 'touchend', 140, 310)
    expect(volver).toHaveBeenCalledOnce()
  })
  test('un arrastre vertical en la franja es scroll: no se cancela ni vuelve', () => {
    const volver = vi.fn()
    render(<ConBorde volver={volver} />)
    const zona = document.querySelector('.volver-borde-zona')!
    tocar(zona, 'touchstart', 6, 300)
    const mover = new Event('touchmove', { bubbles: true, cancelable: true })
    Object.assign(mover, { touches: [{ clientX: 8, clientY: 200 }] })
    zona.dispatchEvent(mover)
    expect(mover.defaultPrevented).toBe(false)
    tocar(zona, 'touchend', 8, 200)
    expect(volver).not.toHaveBeenCalled()
  })
  test('un toque corto en la franja llega a lo que hay debajo', () => {
    const { getByTestId } = render(<ConBorde volver={vi.fn()} />)
    const boton = getByTestId('pegado')
    const pulsado = vi.fn()
    boton.addEventListener('click', pulsado)
    document.elementFromPoint = vi.fn(() => boton)
    const zona = document.querySelector('.volver-borde-zona')!
    tocar(zona, 'touchstart', 6, 300)
    tocar(zona, 'touchend', 6, 300)
    expect(pulsado).toHaveBeenCalledOnce()
  })
  test('al desmontar, quita la franja', () => {
    const { unmount } = render(<ConBorde volver={vi.fn()} />)
    expect(document.querySelector('.volver-borde-zona')).not.toBeNull()
    unmount()
    expect(document.querySelector('.volver-borde-zona')).toBeNull()
  })
})
