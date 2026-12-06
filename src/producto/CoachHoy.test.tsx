import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { Coach } from "./Coach";
import { ServicioCoach } from "./servicio";

afterEach(cleanup);

function renderHoy() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Coach servicio={new ServicioCoach(true)} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
}

it("la tarjeta de revisión ofrece un solo enlace al programa, no dos con el mismo destino", async () => {
  renderHoy();
  const seccion = await screen.findByRole("region", { name: "Revisión de programas" });
  const enlaces = within(seccion).getAllByRole("link");
  expect(enlaces).toHaveLength(1);
  expect(enlaces[0]).toHaveTextContent("Revisar programa");
  expect(enlaces[0]).toHaveAttribute("href", expect.stringContaining("/demo/coach/clientes/"));
  expect(within(seccion).getByText("Nora Díaz")).toBeInTheDocument();
  expect(within(seccion).getByText("Sin publicar")).toBeInTheDocument();
});

it("el resumen de la semana enseña sesiones, cumplimiento y programas por revisar", async () => {
  renderHoy();
  const resumen = await screen.findByRole("region", { name: "Resumen de la semana" });
  // Alicia entrenó hace 3 días; Nora no cuenta porque su plan no está publicado.
  expect(within(resumen).getByRole("img", { name: /de 8 sesiones hechas esta semana$/ })).toBeInTheDocument();
  // El % se mide contra lo que toca hasta hoy y lo dice, para que no choque con «x/8».
  expect(within(resumen).getByRole("img", { name: /^Al ritmo: \d+ por ciento de lo que toca hasta hoy$/ })).toBeInTheDocument();
  expect(within(resumen).getByText(/^\d+ de \d+ hasta hoy$/)).toBeInTheDocument();
  expect(within(resumen).getByRole("img", { name: "1 programa por revisar" })).toBeInTheDocument();
});

it("Tus clientes enlaza cada ficha y marca a quien tiene el plan sin publicar", async () => {
  renderHoy();
  const seccion = await screen.findByRole("region", { name: "Tus clientes" });
  const nora = within(seccion).getByRole("link", { name: /Nora Díaz/ });
  expect(nora).toHaveAttribute("href", "/demo/coach/clientes/demo-persona-3");
  expect(nora).toHaveTextContent("Empieza al publicar su plan");
  expect(nora).toHaveTextContent("Sin publicar");
  expect(within(seccion).getByRole("link", { name: "Ver todos" })).toHaveAttribute("href", "/demo/coach/clientes");
});

it("los pagos pendientes llevan a la lista ya filtrada", async () => {
  renderHoy();
  const enlace = await screen.findByRole("link", { name: /2 pagos pendientes/ });
  expect(enlace).toHaveAttribute("href", "/demo/coach/clientes?pagos=pendientes");
});

it("la actividad de la semana resume las sesiones registradas por día", async () => {
  renderHoy();
  const actividad = await screen.findByRole("region", { name: "Actividad de la semana" });
  expect(within(actividad).getByRole("img", { name: /^Sesiones por día: L \d/ })).toBeInTheDocument();
});

it("Tus clientes enseña primero a quien necesita atención (va tarde o sin publicar)", async () => {
  renderHoy();
  const seccion = await screen.findByRole("region", { name: "Tus clientes" });
  const filas = within(seccion).getAllByRole("link").filter((l) => l.textContent !== "Ver todos");
  const alDia = filas.map((l) => /Al día/.test(l.textContent ?? ""));
  expect(alDia).toEqual([...alDia].sort((a, b) => Number(a) - Number(b)));
  expect(alDia[0]).toBe(false);
});
