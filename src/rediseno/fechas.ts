/** Fechas del rediseño, siempre en hora local. */

/** «Viernes, 5 de diciembre». */
export function fechaLarga(fecha = new Date()): string {
  const texto = fecha.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
  return texto.charAt(0).toLocaleUpperCase("es") + texto.slice(1);
}

/** Fechas ISO (YYYY-MM-DD) de lunes a domingo de la semana actual, en hora local. */
export function diasDeLaSemana(ahora = new Date()): string[] {
  const lunes = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + i);
    return isoLocal(d);
  });
}

export function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const LETRAS_DIA = ["L", "M", "X", "J", "V", "S", "D"] as const;
