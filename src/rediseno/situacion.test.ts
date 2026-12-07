import { expect, it } from "vitest";
import type { EstadoDeAcceso } from "../../shared/v2/suscripcion";
import { numero } from "./formato";
import { iniciales, porAtencion, semanaDe, textoDeSemana, tonoDeSemana, type Semana } from "./situacion";

it("las iniciales ignoran símbolos", () => {
  expect(iniciales("Lucía · QA aislado")).toBe("LQ");
  expect(iniciales("Alicia Rivera")).toBe("AR");
});

it("los decimales van con coma", () => {
  expect(numero(2.5)).toBe("2,5");
  expect(numero(145)).toBe("145");
  expect(numero(1350)).toBe("1350");
});

const semana = (hechas: number, plan: number, quedan: number, acceso?: EstadoDeAcceso, publicado = true) =>
  semanaDe({ publicado, plan, hechas, quedan, acceso });
const etiqueta = (s: Semana) => `${textoDeSemana(s)} (${tonoDeSemana(s)})`;

it("con el programa hecho, «Semana completa» en verde", () => {
  expect(etiqueta(semana(4, 4, 3))).toBe("Semana completa (verde)");
  expect(etiqueta(semana(5, 4, 1))).toBe("Semana completa (verde)");
});

it("si no, cuántas faltan y cuántos días quedan, en singular o plural", () => {
  expect(etiqueta(semana(1, 4, 5))).toBe("Faltan 3 · quedan 5 días (neutro)");
  expect(etiqueta(semana(3, 4, 2))).toBe("Falta 1 · quedan 2 días (neutro)");
  // El domingo sólo queda hoy.
  expect(etiqueta(semana(3, 4, 1))).toBe("Falta 1 · queda hoy (neutro)");
});

it("en ámbar sólo si faltan más sesiones que días", () => {
  expect(etiqueta(semana(0, 4, 4))).toBe("Faltan 4 · quedan 4 días (neutro)");
  expect(etiqueta(semana(0, 4, 3))).toBe("Faltan 4 · quedan 3 días (ambar)");
  expect(etiqueta(semana(2, 4, 1))).toBe("Faltan 2 · queda hoy (ambar)");
});

it("si el pago no le deja entrenar no se pinta en ámbar: ya avisa la insignia de pago", () => {
  for (const estado of ["pausada", "vencida", "sin_suscripcion"] as const)
    expect(etiqueta(semana(0, 4, 2, { estado, puedeEntrenar: false }))).toBe("Faltan 4 · quedan 2 días (neutro)");
  expect(etiqueta(semana(0, 4, 2, { estado: "gracia", puedeEntrenar: true, graciaHasta: 0 }))).toBe("Faltan 4 · quedan 2 días (ambar)");
});

it("«Sin publicar» sigue igual, y un programa antiguo sin sesiones no se da por completo", () => {
  expect(etiqueta(semana(0, 4, 3, undefined, false))).toBe("Sin publicar (ambar)");
  expect(etiqueta(semana(0, 0, 3))).toBe("Sin sesiones (ambar)");
});

it("ordena: ámbar (más desfase arriba), grises (más faltan arriba), sin publicar y completas", () => {
  const lista: [string, Semana][] = [
    ["completa", semana(4, 4, 2)],
    ["gris-1", semana(3, 4, 2)],
    ["sin-publicar", semana(0, 4, 2, undefined, false)],
    ["ambar-1", semana(1, 4, 2)],
    ["gris-2", semana(2, 4, 2)],
    ["ambar-2", semana(0, 4, 2)],
    ["gris-2b", semana(2, 4, 2)],
  ];
  expect(porAtencion(lista, ([, s]) => s).map(([n]) => n))
    .toEqual(["ambar-2", "ambar-1", "gris-2", "gris-2b", "gris-1", "sin-publicar", "completa"]);
});
