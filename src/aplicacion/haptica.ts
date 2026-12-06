/**
 * Vibración en los momentos clave: completar una serie, guardar y el fin del
 * descanso. Donde el teléfono no puede, no pasa nada.
 *
 * - Android y otros: `navigator.vibrate`.
 * - iPhone: Safari no tiene `vibrate`. EXPERIMENTO: desde iOS 18, cambiar un
 *   `<input type="checkbox" switch>` da un toque háptico, también si se pulsa su
 *   `<label>` desde código. Sólo funciona dentro de un toque del usuario (no en
 *   el fin del descanso, que llega por temporizador) y hay que confirmarlo en
 *   un iPhone real.
 */

export type TipoVibracion = 'toque' | 'exito' | 'aviso'

const PATRONES: Readonly<Record<TipoVibracion, number | number[]>> = {
  toque: 12,
  exito: [14, 60, 22],
  aviso: [30, 80, 30, 80, 60],
}

function esIphone(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent)
}

/** El interruptor oculto de iOS 18 (experimento). */
function tocarInterruptor() {
  const etiqueta = document.createElement('label')
  etiqueta.setAttribute('aria-hidden', 'true')
  etiqueta.style.cssText = 'position:fixed;left:-200px;top:0;opacity:0;pointer-events:none'
  const interruptor = document.createElement('input')
  interruptor.type = 'checkbox'
  interruptor.setAttribute('switch', '')
  interruptor.tabIndex = -1
  etiqueta.appendChild(interruptor)
  document.body.appendChild(etiqueta)
  etiqueta.click()
  etiqueta.remove()
}

export function vibrar(tipo: TipoVibracion = 'toque'): void {
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(PATRONES[tipo])
      return
    }
    if (esIphone()) {
      tocarInterruptor()
      // Un segundo toque marca el éxito, como el doble pulso de Android.
      if (tipo !== 'toque') window.setTimeout(tocarInterruptor, 90)
    }
  } catch {
    /* Sin vibración: la pantalla ya confirma la acción. */
  }
}

/** Botones de guardar o publicar, por su texto: hay muchos y en varios paneles. */
const GUARDAR = /^\s*(Guardar|Publicar|Revisado · Publicar|Añadir a mi biblioteca)/

/**
 * Un toque corto al pulsar cualquier botón de guardar o publicar (coach y
 * cliente). Escucha `click`, que no interviene en el scroll.
 */
export function vibrarAlGuardar(): () => void {
  const alPulsar = (e: MouseEvent) => {
    const boton = e.target instanceof Element ? e.target.closest('button, a[href]') : null
    if (!boton || (boton as HTMLButtonElement).disabled || boton.getAttribute('aria-disabled') === 'true') return
    if (GUARDAR.test(boton.textContent ?? '')) vibrar('toque')
  }
  document.addEventListener('click', alPulsar, { capture: true, passive: true })
  return () => document.removeEventListener('click', alPulsar, { capture: true })
}
