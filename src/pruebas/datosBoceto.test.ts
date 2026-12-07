import { describe, expect, it } from "vitest";
import { esquemas } from "../../shared/v2/contratos";
import { sumarDias } from "../../shared/calendario";
import { semanaDe, textoDeSemana, tonoDeSemana } from "../rediseno/situacion";
import { generarDatosBoceto } from "./datosBoceto";

/** Las 10 de la mañana en Puerto Rico, `dias` después del lunes 7-dic-2026. */
const diaDeLaSemana = (dias: number) => new Date(`${sumarDias("2026-12-07", dias)}T10:00:00-04:00`);
const SABADO = new Date("2026-12-05T09:00:00-04:00");

function semanaEnCurso(dias: number) {
  const datos = generarDatosBoceto(diaDeLaSemana(dias));
  const desde = "2026-12-07", hasta = sumarDias(desde, dias);
  return Object.fromEntries(datos.map((c) => [c.persona.nombre,
    c.documentos.filter((d) => d.tipo === "entrenamiento")
      .map((d) => (d.datos as { fecha: string }).fecha).filter((f) => f >= desde && f <= hasta)]));
}

describe("datos del boceto para staging", () => {
  it("cada documento pasa los esquemas del servidor", () => {
    for (const cliente of generarDatosBoceto(SABADO))
      for (const d of cliente.documentos) expect(() => esquemas[d.tipo].parse(d.datos), `${d.tipo} ${d.id}`).not.toThrow();
  });

  it("los cinco clientes del boceto, con emails de prueba y Nora sin publicar", () => {
    const datos = generarDatosBoceto(SABADO);
    expect(datos.map((c) => c.persona.nombre)).toEqual(["Alicia Rivera", "Lucía Paredes", "Andrés Molina", "Marcos Vega", "Nora Díaz"]);
    expect(datos.every((c) => c.persona.email.endsWith("@example.test"))).toBe(true);
    const nora = datos.find((c) => c.persona.nombre === "Nora Díaz")!;
    expect(nora.sesiones).toBe(0);
    expect((nora.documentos.find((d) => d.tipo === "plan")!.datos as { estado: string }).estado).toBe("borrador");
  });

  it("la sentadilla de Alicia progresa de ~120 a ~145 lb/lado y hay una sesión al 88 %", () => {
    const alicia = generarDatosBoceto(SABADO)[0]!;
    const sentadilla = alicia.documentos.filter((d) => d.tipo === "serie" && (d.datos as { ejercicioId: string }).ejercicioId === "sentadilla-barra")
      .map((d) => (d.datos as { pesoRegistradoLb: number }).pesoRegistradoLb);
    expect(sentadilla[0]).toBe(120);
    expect(Math.max(...sentadilla)).toBeGreaterThanOrEqual(140);
    const porSesion = new Map<string, number>();
    for (const d of alicia.documentos.filter((x) => x.tipo === "serie"))
      porSesion.set((d.datos as { sesionId: string }).sesionId, (porSesion.get((d.datos as { sesionId: string }).sesionId) ?? 0) + 1);
    expect([...porSesion.values()]).toContain(14);
  });

  it("la semana en curso siempre tiene actividad, sea el día que sea", () => {
    for (let i = 0; i < 7; i++) {
      const semana = semanaEnCurso(i);
      const hoy = sumarDias("2026-12-07", i);
      // Lucía entrena de lunes a jueves seguidos; Andrés, los días de su plan.
      expect(semana["Lucía Paredes"]!.length, `día ${i}`).toBe(Math.min(i + 1, 4));
      expect(semana["Andrés Molina"]!.length, `día ${i}`).toBe([0, 1, 3, 4].filter((d) => d <= i).length);
      // Alicia deja libre el día de hoy para entrenar ella.
      expect(semana["Alicia Rivera"]!.length, `día ${i}`).toBe([0, 1, 3, 4].filter((d) => d < i).length);
      expect(semana["Alicia Rivera"]).not.toContain(hoy);
      expect(semana["Marcos Vega"], `día ${i}`).toEqual([]);
    }
  });

  it("enseña cada etiqueta de la semana, sin estimaciones", () => {
    const etiquetas = (dias: number) => Object.fromEntries(Object.entries(semanaEnCurso(dias)).map(([nombre, fechas]) => {
      const s = semanaDe({ publicado: nombre !== "Nora Díaz", plan: 4, hechas: fechas.length, quedan: 7 - dias });
      return [nombre, `${textoDeSemana(s)} (${tonoDeSemana(s)})`];
    }));
    expect(etiquetas(0)).toEqual({
      "Alicia Rivera": "Faltan 4 · quedan 7 días (neutro)",
      "Lucía Paredes": "Faltan 3 · quedan 7 días (neutro)",
      "Andrés Molina": "Faltan 3 · quedan 7 días (neutro)",
      "Marcos Vega": "Faltan 4 · quedan 7 días (neutro)",
      "Nora Díaz": "Sin publicar (ambar)",
    });
    expect(etiquetas(4)).toEqual({
      "Alicia Rivera": "Falta 1 · quedan 3 días (neutro)",
      "Lucía Paredes": "Semana completa (verde)",
      "Andrés Molina": "Semana completa (verde)",
      "Marcos Vega": "Faltan 4 · quedan 3 días (ambar)",
      "Nora Díaz": "Sin publicar (ambar)",
    });
  });

  it("es determinista para una misma fecha", () => {
    const a = JSON.stringify(generarDatosBoceto(SABADO));
    expect(JSON.stringify(generarDatosBoceto(new Date("2026-12-05T20:00:00-04:00")))).toBe(a);
  });
});
