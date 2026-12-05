import { expect, it } from "vitest";
import { numero } from "./formato";
import { iniciales } from "./situacion";

it("las iniciales ignoran símbolos", () => {
  expect(iniciales("Lucía · QA aislado")).toBe("LQ");
  expect(iniciales("Alicia Rivera")).toBe("AR");
});

it("los decimales van con coma", () => {
  expect(numero(2.5)).toBe("2,5");
  expect(numero(145)).toBe("145");
  expect(numero(1350)).toBe("1350");
});
