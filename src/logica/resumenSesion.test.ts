import { describe, expect, it } from "vitest";
import type { Sesion, SerieRegistrada } from "../dominio/tipos";
import { resumirSesion, sesionCompleta } from "./resumenSesion";

const sesion = (completadaEn?: string) =>
  ({ id: "s", fecha: "2026-12-01", completadaEn, prescripcion: { slots: [{ seriesObjetivo: 2 }, { seriesObjetivo: 2 }] } }) as unknown as Sesion;
const series = (n: number, calentamiento = 0) =>
  [...Array(n + calentamiento)].map((_, i) => ({ esCalentamiento: i < calentamiento })) as unknown as SerieRegistrada[];

describe("resumen de una sesión", () => {
  it("cuenta las series de trabajo y el porcentaje sobre las previstas", () => {
    expect(resumirSesion(sesion("x"), series(3, 2))).toMatchObject({ hechas: 3, porcentaje: 75, minutos: null });
  });

  it("solo es completa si está terminada y con todas sus series", () => {
    expect(sesionCompleta(sesion("x"), series(4))).toBe(true);
    expect(sesionCompleta(sesion("x"), series(3))).toBe(false);
    expect(sesionCompleta(sesion(), series(4))).toBe(false);
  });
});
