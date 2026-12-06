import { describe, expect, it } from "vitest";
import { esquemas } from "../../shared/v2/contratos";
import { generarDatosBoceto, isoDe } from "./datosBoceto";

const LUNES = new Date(2026, 11, 7, 10); // lunes 7-dic-2026

function semanaDe(hoy: Date) {
  const datos = generarDatosBoceto(hoy);
  const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const desde = isoDe(lunes), hasta = isoDe(hoy);
  return Object.fromEntries(datos.map((c) => [c.persona.nombre,
    c.documentos.filter((d) => d.tipo === "entrenamiento")
      .map((d) => (d.datos as { fecha: string }).fecha).filter((f) => f >= desde && f <= hasta)]));
}

describe("datos del boceto para staging", () => {
  it("cada documento pasa los esquemas del servidor", () => {
    for (const cliente of generarDatosBoceto(new Date(2026, 11, 5, 9)))
      for (const d of cliente.documentos) expect(() => esquemas[d.tipo].parse(d.datos), `${d.tipo} ${d.id}`).not.toThrow();
  });

  it("los cinco clientes del boceto, con emails de prueba y Nora sin publicar", () => {
    const datos = generarDatosBoceto(new Date(2026, 11, 5, 9));
    expect(datos.map((c) => c.persona.nombre)).toEqual(["Alicia Rivera", "Lucía Paredes", "Andrés Molina", "Marcos Vega", "Nora Díaz"]);
    expect(datos.every((c) => c.persona.email.endsWith("@example.test"))).toBe(true);
    const nora = datos.find((c) => c.persona.nombre === "Nora Díaz")!;
    expect(nora.sesiones).toBe(0);
    expect((nora.documentos.find((d) => d.tipo === "plan")!.datos as { estado: string }).estado).toBe("borrador");
  });

  it("la sentadilla de Alicia progresa de ~120 a ~145 lb/lado y hay una sesión al 88 %", () => {
    const alicia = generarDatosBoceto(new Date(2026, 11, 5, 9))[0]!;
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
      const hoy = new Date(LUNES.getFullYear(), LUNES.getMonth(), LUNES.getDate() + i, 10);
      const semana = semanaDe(hoy);
      const esperadas = Math.floor((4 * (i + 1)) / 7);
      expect(semana["Lucía Paredes"]!.length).toBeGreaterThanOrEqual(Math.max(1, esperadas));
      expect(semana["Andrés Molina"]!.length).toBeGreaterThanOrEqual(Math.max(1, esperadas));
      expect(semana["Alicia Rivera"]!.length).toBeGreaterThanOrEqual(esperadas);
      // Alicia deja libre el día de hoy para entrenar ella.
      expect(semana["Alicia Rivera"]).not.toContain(isoDe(hoy));
      if (esperadas > 0) expect(semana["Marcos Vega"]!.length).toBeLessThan(esperadas);
    }
  });

  it("es determinista para una misma fecha", () => {
    const a = JSON.stringify(generarDatosBoceto(new Date(2026, 11, 5, 9)));
    expect(JSON.stringify(generarDatosBoceto(new Date(2026, 11, 5, 20)))).toBe(a);
  });
});
