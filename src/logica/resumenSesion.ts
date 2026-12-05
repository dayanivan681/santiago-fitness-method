import type { Sesion, SerieRegistrada } from "../dominio/tipos";

/** Series de trabajo, minutos y lo completa que quedó cada sesión, como en el boceto. */
export function resumirSesion(sesion: Sesion, series: readonly SerieRegistrada[]) {
  const hechas = series.filter((s) => !s.esCalentamiento).length;
  const objetivo = sesion.prescripcion?.slots.reduce((n, s) => n + s.seriesObjetivo, 0) ?? 0;
  const instantes = series.map((s) => (s.instante ? Date.parse(s.instante) : NaN)).filter(Number.isFinite).sort((a, b) => a - b);
  const minutos = instantes.length >= 2 ? Math.round((instantes[instantes.length - 1]! - instantes[0]!) / 60000) : 0;
  return {
    hechas,
    // Sin duración fiable no se inventan minutos.
    minutos: minutos >= 5 && minutos <= 240 ? minutos : null,
    porcentaje: objetivo ? Math.min(100, Math.round((hechas / objetivo) * 100)) : 100,
  };
}

/** Terminada y con todas sus series hechas: el logro «Completas» sólo cuenta éstas. */
export function sesionCompleta(sesion: Sesion, series: readonly SerieRegistrada[]): boolean {
  return Boolean(sesion.completadaEn) && resumirSesion(sesion, series).porcentaje >= 100;
}
