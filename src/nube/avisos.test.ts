import { describe, expect, test } from "vitest";
import { estadoCambiar, estadoNube } from "./cloud";
import { siCambia, suscribir } from "./eventos";

describe("avisos a la app sólo cuando algo cambia", () => {
  test("una sincronización que deja el estado igual no vuelve a pintar", () => {
    let avisos = 0;
    const quitar = suscribir(() => avisos++);
    estadoCambiar({ conectado: true, mensaje: "", bloqueado: false });
    const antes = avisos;
    expect(estadoCambiar({ conectado: true, mensaje: "" })).toBe(false);
    expect(avisos).toBe(antes);
    quitar();
  });
  test("una revocación avisa en el acto", () => {
    let avisos = 0;
    const quitar = suscribir(() => avisos++);
    expect(estadoCambiar({ bloqueado: true })).toBe(true);
    expect(estadoNube.bloqueado).toBe(true);
    expect(avisos).toBe(1);
    estadoCambiar({ bloqueado: false });
    quitar();
  });
  test("siCambia conserva el valor anterior si la respuesta es igual", () => {
    const anterior = [{ id: "a", creado_en: 1 }];
    expect(siCambia([{ id: "a", creado_en: 1 }])(anterior)).toBe(anterior);
    const nuevo = [{ id: "b", creado_en: 2 }];
    expect(siCambia(nuevo)(anterior)).toBe(nuevo);
  });
});
