/** Fechas del rediseño, siempre en el calendario de Puerto Rico (`shared/calendario`). */
import { ZONA_HORARIA } from "../../shared/calendario";

export { diasDeLaSemana, fechaEnPuertoRico as hoyEnPuertoRico } from "../../shared/calendario";

/** «Viernes, 5 de diciembre»: el día en Puerto Rico. */
export function fechaLarga(fecha = new Date()): string {
  const texto = fecha.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", timeZone: ZONA_HORARIA });
  return texto.charAt(0).toLocaleUpperCase("es") + texto.slice(1);
}

export const LETRAS_DIA = ["L", "M", "X", "J", "V", "S", "D"] as const;
