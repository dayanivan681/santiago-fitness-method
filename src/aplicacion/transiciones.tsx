/**
 * Transiciones de pantalla al estilo de una app nativa.
 *
 * Una web cambia de pantalla con un corte seco; iOS desliza hacia dentro al
 * avanzar y hacia fuera al volver, y funde al cambiar de pestaña. Aquí se usa
 * la View Transitions API (Safari 18+, Chrome): el navegador fotografía la
 * pantalla vieja, se pinta la nueva y el CSS anima entre las dos.
 *
 * Sin la API, o con «Reducir movimiento», el cambio es inmediato como siempre.
 */
import { useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, type Location } from 'react-router'

export type Direccion = 'adelante' | 'atras' | 'lateral'

type TransicionDeVista = {
  readonly ready: Promise<void>
  readonly updateCallbackDone: Promise<void>
  readonly finished: Promise<void>
}

type DocumentoConTransiciones = Document & {
  startViewTransition?: (actualizar: () => void) => TransicionDeVista
}

function profundidad(ruta: string): number {
  return ruta.split('/').filter(Boolean).length
}

/**
 * Las raíces de la barra de pestañas (Hoy, Biblioteca, Progreso, Clientes) del
 * cliente y del coach, reales o de demo. Hoy es la base y las demás cuelgan de
 * ella, pero entre pestañas no se avanza ni se vuelve: se cambia.
 */
const PESTANA = /^(\/demo\/(cliente|coach)|\/admin)?(\/(biblioteca|progreso|clientes))?\/?$/

/** Entre pestañas, fundido; más profunda = avanzar; menos = volver. */
export function direccionEntre(desde: string, hacia: string): Direccion {
  if (PESTANA.test(desde) && PESTANA.test(hacia)) return 'lateral'
  const a = profundidad(desde)
  const b = profundidad(hacia)
  return b > a ? 'adelante' : b < a ? 'atras' : 'lateral'
}

export function movimientoReducido(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

function suscribirMovimiento(cambio: () => void) {
  if (typeof matchMedia !== 'function') return () => {}
  const consulta = matchMedia('(prefers-reduced-motion: reduce)')
  consulta.addEventListener('change', cambio)
  return () => consulta.removeEventListener('change', cambio)
}

export function useMovimientoReducido(): boolean {
  return useSyncExternalStore(suscribirMovimiento, movimientoReducido, () => true)
}

/** La transición en curso: sólo ella puede quitar la dirección al terminar. */
let transicionActual: TransicionDeVista | null = null

const ignorar = () => {}

/**
 * Cambia lo que se ve dentro de una transición. `actualizar` tiene que pintar
 * de forma síncrona (setState envuelto en flushSync lo hace).
 *
 * El navegador se salta una transición si empieza otra antes de que acabe o si
 * la página está oculta, y entonces rechaza `ready` («AbortError: Transition
 * was skipped», «InvalidStateError… hidden»). Es normal y el cambio se pinta
 * igual, así que se captura: antes salía en la consola como «Uncaught (in
 * promise)» en cada salto. `updateCallbackDone` no se captura: sólo falla si
 * falla `actualizar`, y eso sí debe verse.
 */
export function conTransicion(direccion: Direccion, actualizar: () => void) {
  const documento = document as DocumentoConTransiciones
  if (!documento.startViewTransition || movimientoReducido()) {
    actualizar()
    return
  }
  document.documentElement.dataset.transicion = direccion
  const transicion = documento.startViewTransition(() => flushSync(actualizar))
  transicionActual = transicion
  void transicion.ready.catch(ignorar)
  void transicion.finished.catch(ignorar).finally(() => {
    // Una transición saltada termina cuando la nueva ya ha puesto su dirección:
    // borrarla aquí dejaba a la nueva sin su animación de avanzar o volver.
    if (transicionActual !== transicion) return
    transicionActual = null
    delete document.documentElement.dataset.transicion
  })
}

/**
 * La ubicación que se pinta va un paso por detrás de la real: cuando cambia la
 * ruta, se fotografía la pantalla actual y sólo entonces se pinta la nueva.
 * Los cambios de búsqueda o de estado en la misma ruta no se animan.
 */
export function useUbicacionConTransicion(): Location {
  const ubicacion = useLocation()
  const [mostrada, setMostrada] = useState(ubicacion)
  useLayoutEffect(() => {
    if (ubicacion.key === mostrada.key) return
    if (ubicacion.pathname === mostrada.pathname) {
      // Sincroniza con el historial del navegador, que es externo a React.
      // oxlint-disable-next-line react/set-state-in-effect
      setMostrada(ubicacion)
      return
    }
    conTransicion(direccionEntre(mostrada.pathname, ubicacion.pathname), () => setMostrada(ubicacion))
  }, [ubicacion, mostrada])
  return mostrada
}
