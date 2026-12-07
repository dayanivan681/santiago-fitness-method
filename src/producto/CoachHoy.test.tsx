import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Coach } from "./Coach";
import { ServicioCoach } from "./servicio";

// Viernes 11-dic-2026 a mediodía en Puerto Rico: quedan 3 días. Alicia entrenó
// hace 3 días (el martes), Marcos nada y Nora no tiene el plan publicado.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-11T12:00:00-04:00"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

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

it("el resumen de la semana enseña sesiones hechas y programas por revisar, sin estimaciones", async () => {
  renderHoy();
  const resumen = await screen.findByRole("region", { name: "Resumen de la semana" });
  // Nora no cuenta porque su plan no está publicado.
  expect(within(resumen).getByRole("img", { name: "1 de 8 sesiones hechas esta semana" })).toBeInTheDocument();
  expect(within(resumen).getByRole("img", { name: "1 programa por revisar" })).toBeInTheDocument();
  // Sin el anillo «Al ritmo» ni el «x de y hasta hoy»: era una estimación.
  expect(resumen.textContent).not.toMatch(/Al ritmo|hasta hoy|%/);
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

it("Tus clientes dice cuántas faltan y cuántos días quedan, y enseña primero lo urgente", async () => {
  renderHoy();
  const seccion = await screen.findByRole("region", { name: "Tus clientes" });
  const filas = within(seccion).getAllByRole("link").filter((l) => l.textContent !== "Ver todos");
  expect(filas.map((l) => l.querySelector("strong")?.textContent)).toEqual(["Marcos Vega", "Alicia Rivera", "Nora Díaz"]);
  // Marcos: le faltan más sesiones que días, en ámbar. Alicia llega a tiempo, en gris.
  expect(filas[0]).toHaveTextContent("0 de 4 esta semana");
  expect(within(filas[0]!).getByText("Faltan 4 · quedan 3 días")).toHaveClass("rd-estado--ambar");
  expect(filas[1]).toHaveTextContent("1 de 4 esta semana");
  expect(within(filas[1]!).getByText("Faltan 3 · quedan 3 días")).toHaveClass("rd-estado--neutro");
  expect(seccion.textContent).not.toMatch(/Va tarde|Al día/);
});
