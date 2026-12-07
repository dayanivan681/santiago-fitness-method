/**
 * Ejecuta `fn` como si el teléfono estuviera en otra zona horaria. Node aplica
 * `TZ` al momento; al salir se deja como estaba.
 */
export function enZona<T>(zona: string, fn: () => T): T {
  const anterior = process.env.TZ
  process.env.TZ = zona
  try {
    return fn()
  } finally {
    if (anterior === undefined) delete process.env.TZ
    else process.env.TZ = anterior
  }
}
