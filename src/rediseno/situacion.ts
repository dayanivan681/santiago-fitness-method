/** Estado de cada cliente en el rediseño y textos de su fila. */

export type Situacion = "alDia" | "vaTarde" | "sinPublicar";

export const COLOR_SITUACION: Record<Situacion, string> = {
  alDia: "#4cc38a",
  vaTarde: "#e8b23a",
  sinPublicar: "#e8b23a",
};

/** «Lucía · QA aislado» → «LQ»: sólo cuentan las palabras que empiezan por letra. */
export function iniciales(nombre: string): string {
  return nombre.split(/\s+/).filter((p) => /^\p{L}/u.test(p)).slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("es")).join("");
}
