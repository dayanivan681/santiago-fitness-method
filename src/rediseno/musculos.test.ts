import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLOR_GRUPO, GRUPO_DE_MUSCULO } from "./musculos";
import { COLOR_SITUACION } from "./situacion";

const luminancia = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
};

describe("paleta de músculos", () => {
  it("cada grupo pasa AA sobre su fondo y sobre la tarjeta", () => {
    for (const { texto, fondo } of Object.values(COLOR_GRUPO)) {
      expect(contraste(texto, fondo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(texto, "#141618")).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("no repite los colores de estado y la hoja de estilos usa los mismos valores", () => {
    const css = readFileSync("src/rediseno/rediseno.css", "utf8");
    const estados = Object.values(COLOR_SITUACION);
    for (const [grupo, { texto, fondo }] of Object.entries(COLOR_GRUPO)) {
      expect(estados).not.toContain(texto);
      expect(css).toContain(`.rd-musculo--${grupo} { --rd-m-texto: ${texto}; --rd-m-fondo: ${fondo}; }`);
    }
  });

  it("todos los músculos tienen grupo", () => {
    expect(Object.values(GRUPO_DE_MUSCULO).every((g) => g in COLOR_GRUPO)).toBe(true);
  });
});

describe("nombres de las etiquetas", () => {
  it("llevan sus tildes", async () => {
    const { NOMBRE_MUSCULO } = await import("../dominio/etiquetas");
    expect(NOMBRE_MUSCULO).toMatchObject({ biceps: "Bíceps", triceps: "Tríceps", gluteos: "Glúteos", cuadriceps: "Cuádriceps" });
  });
});
