/** Cómo va la semana de cada cliente en el panel del coach, y los textos de su fila. */
import type { EstadoDeAcceso } from "../../shared/v2/suscripcion";

export type Situacion = "completa" | "faltan" | "sinPublicar";

export interface Semana {
  readonly situacion: Situacion;
  readonly publicado: boolean;
  /** Sesiones terminadas esta semana (de lunes a hoy, en Puerto Rico). */
  readonly hechas: number;
  /** Sesiones del programa publicado. */
  readonly plan: number;
  /** Las que faltan para completar la semana. */
  readonly faltan: number;
  /** Días hasta el domingo, contando hoy. */
  readonly quedan: number;
  /**
   * En ámbar: le faltan más sesiones que días. No si el pago no le deja
   * entrenar: de eso ya avisa la insignia de pago.
   */
  readonly ambar: boolean;
}

export function semanaDe({ publicado, plan, hechas, quedan, acceso }: {
  publicado: boolean;
  plan: number;
  hechas: number;
  quedan: number;
  /** Sólo cuando los pagos están activos. */
  acceso?: EstadoDeAcceso;
}): Semana {
  const faltan = Math.max(0, plan - hechas);
  const base = { publicado, hechas, plan, faltan, quedan, ambar: false };
  // Un programa antiguo sin sesiones no tiene semana que completar.
  if (!publicado || plan === 0) return { ...base, situacion: "sinPublicar" };
  if (faltan === 0) return { ...base, situacion: "completa" };
  const bloqueado = acceso !== undefined && !acceso.puedeEntrenar;
  return { ...base, situacion: "faltan", ambar: faltan > quedan && !bloqueado };
}

/** «Semana completa», «Faltan 2 · quedan 3 días», «Falta 1 · queda hoy», «Sin publicar». */
export function textoDeSemana(s: Semana): string {
  if (s.situacion === "sinPublicar") return s.publicado ? "Sin sesiones" : "Sin publicar";
  if (s.situacion === "completa") return "Semana completa";
  const faltan = s.faltan === 1 ? "Falta 1" : `Faltan ${s.faltan}`;
  // Sólo el domingo queda un día, y ese día es hoy.
  const quedan = s.quedan === 1 ? "queda hoy" : `quedan ${s.quedan} días`;
  return `${faltan} · ${quedan}`;
}

export type Tono = "verde" | "ambar" | "neutro";

export function tonoDeSemana(s: Semana): Tono {
  if (s.situacion === "completa") return "verde";
  if (s.situacion === "sinPublicar") return "ambar";
  return s.ambar ? "ambar" : "neutro";
}

export const COLOR_TONO: Record<Tono, string> = {
  verde: "#4cc38a",
  ambar: "#e8b23a",
  neutro: "#a5a6a8",
};

/**
 * Orden de la lista: primero los ámbar (a quien más le falta respecto a los
 * días que quedan, arriba), luego los grises (más faltan, arriba), luego los
 * que no tienen programa publicado y al final las semanas completas. A
 * igualdad, el orden de siempre.
 */
export function porAtencion<T>(lista: readonly T[], semana: (x: T) => Semana): T[] {
  const grupo = (s: Semana) => s.ambar ? 0 : s.situacion === "faltan" ? 1 : s.situacion === "sinPublicar" ? 2 : 3;
  const urgencia = (s: Semana) => s.ambar ? s.faltan - s.quedan : s.situacion === "faltan" ? s.faltan : 0;
  return lista.map((x, i) => ({ x, i, s: semana(x) }))
    .sort((a, b) => grupo(a.s) - grupo(b.s) || urgencia(b.s) - urgencia(a.s) || a.i - b.i)
    .map(({ x }) => x);
}

/** «Lucía · QA aislado» → «LQ»: sólo cuentan las palabras que empiezan por letra. */
export function iniciales(nombre: string): string {
  return nombre.split(/\s+/).filter((p) => /^\p{L}/u.test(p)).slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("es")).join("");
}
