import { useSyncExternalStore } from "react";
import { useLiveQuery as consultarDexie } from "dexie-react-hooks";
let revision = 0;
const oyentes = new Set<() => void>();
export function notificar() {
  revision++;
  for (const f of oyentes) f();
}
export function suscribir(f: () => void) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}
/**
 * Para `setEstado(siCambia(nuevo))`: conserva el valor anterior si la respuesta
 * trae lo mismo, y React no vuelve a pintar. Las consultas periódicas casi
 * siempre devuelven lo mismo. Sólo para datos JSON (no `Map` ni `Set`).
 */
export function siCambia<T>(nuevo: T): (anterior: T) => T {
  const texto = JSON.stringify(nuevo);
  return (anterior) => (JSON.stringify(anterior) === texto ? anterior : nuevo);
}
export function useRevision() {
  return useSyncExternalStore(suscribir, () => revision);
}
export function useLiveQuery<T>(
  consulta: () => T | Promise<T>,
  deps: unknown[] = [],
  valorInicial?: T,
): T | undefined {
  const r = useRevision();
  return consultarDexie(consulta, [...deps, r], valorInicial);
}
