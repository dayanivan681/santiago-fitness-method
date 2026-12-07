import { describe, expect, it } from "vitest";
import { diasDeLaSemana, diasQueQuedan, fechaEnPuertoRico, indiceDelDia, lunesDe, sumarDias } from "./calendario";
import { enZona } from "../src/pruebas/zonaHoraria";

describe("calendario de Puerto Rico", () => {
  it("hoy es el día de Puerto Rico, no el UTC ni el del teléfono", () => {
    // 21:00 del domingo en Puerto Rico = 01:00 del lunes en UTC = 02:00 del lunes en Madrid.
    const domingoNoche = new Date("2026-12-13T21:00:00-04:00");
    expect(fechaEnPuertoRico(domingoNoche)).toBe("2026-12-13");
    enZona("Europe/Madrid", () => expect(fechaEnPuertoRico(domingoNoche)).toBe("2026-12-13"));
    enZona("Asia/Tokyo", () => expect(fechaEnPuertoRico(domingoNoche)).toBe("2026-12-13"));
  });

  it("la semana va de lunes a domingo y cambia a medianoche de Puerto Rico", () => {
    expect(diasDeLaSemana(new Date("2026-12-13T21:00:00-04:00"))).toEqual(
      ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
    expect(diasDeLaSemana(new Date("2026-12-14T00:30:00-04:00"))[0]).toBe("2026-12-14");
  });

  it("cuenta los días que quedan contando hoy: 7 el lunes y 1 el domingo", () => {
    expect(diasQueQuedan(new Date("2026-12-14T00:30:00-04:00"))).toBe(7);
    expect(diasQueQuedan(new Date("2026-12-11T12:00:00-04:00"))).toBe(3);
    expect(diasQueQuedan(new Date("2026-12-13T21:00:00-04:00"))).toBe(1);
    // En California aún es domingo por la tarde, pero en Puerto Rico ya es lunes.
    enZona("America/Los_Angeles", () =>
      expect(diasQueQuedan(new Date("2026-12-13T21:30:00-08:00"))).toBe(7));
  });

  it("suma días y halla el lunes cruzando mes y año", () => {
    expect(sumarDias("2026-12-28", 7)).toBe("2027-01-04");
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
    expect(lunesDe("2027-01-01")).toBe("2026-12-28");
    expect(indiceDelDia("2026-12-07")).toBe(0);
    expect(indiceDelDia("2026-12-13")).toBe(6);
  });
});
