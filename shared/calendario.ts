/**
 * El calendario de la app es el de Puerto Rico, donde entrenan Santiago y sus
 * clientes: «hoy» y «esta semana» (de lunes a domingo) son los mismos en el
 * teléfono del cliente, en el panel del coach y en el servidor, esté donde esté
 * cada uno. Puerto Rico va a UTC−4 todo el año, sin horario de verano.
 *
 * Las fechas son cadenas AAAA-MM-DD y se suman sin pasar por la hora del
 * teléfono, así que un teléfono en Madrid o en California cuenta igual.
 */
export const ZONA_HORARIA = "America/Puerto_Rico";

const FORMATO = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_HORARIA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Hoy en Puerto Rico, AAAA-MM-DD. */
export function fechaEnPuertoRico(ahora: Date = new Date()): string {
  const partes = Object.fromEntries(FORMATO.formatToParts(ahora).map((p) => [p.type, p.value]));
  return `${partes.year}-${partes.month}-${partes.day}`;
}

const aFecha = (fecha: string) => new Date(`${fecha}T00:00:00Z`);

/** La fecha `dias` después (o antes, si es negativo). */
export function sumarDias(fecha: string, dias: number): string {
  const d = aFecha(fecha);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Posición en la semana: 0 el lunes, 6 el domingo. */
export function indiceDelDia(fecha: string): number {
  return (aFecha(fecha).getUTCDay() + 6) % 7;
}

/** El lunes de la semana de una fecha. */
export function lunesDe(fecha: string): string {
  return sumarDias(fecha, -indiceDelDia(fecha));
}

/** De lunes a domingo, la semana en curso en Puerto Rico. */
export function diasDeLaSemana(ahora: Date = new Date()): string[] {
  const lunes = lunesDe(fechaEnPuertoRico(ahora));
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

/** Días que quedan hasta el domingo, contando hoy: el lunes 7 y el domingo 1. */
export function diasQueQuedan(ahora: Date = new Date()): number {
  return 7 - indiceDelDia(fechaEnPuertoRico(ahora));
}
