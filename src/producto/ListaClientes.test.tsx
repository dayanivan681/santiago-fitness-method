import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Coach } from "./Coach";
import { planBase, ServicioCoach } from "./servicio";

// Viernes 11-dic-2026 en Puerto Rico: Alicia entrenó el martes, Marcos nada.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-11T12:00:00-04:00"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("la lista de clientes cuenta las sesiones del programa, no los días del perfil", async () => {
  const servicio = new ServicioCoach(true);
  const [alicia] = servicio.clientes;
  alicia.plan = { ...planBase(alicia.perfil.id, 5), estado: "publicado", revisado: true };
  expect(alicia.perfil.frecuenciaEntrenamiento).toBe(4);
  render(
    <MemoryRouter initialEntries={["/clientes"]}>
      <Coach servicio={servicio} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
  const filaDe = async (nombre: string) => screen.findByRole("link", { name: new RegExp(nombre) });
  const fila = await filaDe("Alicia Rivera");
  // El anillo compara con las sesiones del programa (5), no con los 4 días del perfil.
  expect(fila).toHaveTextContent("1 de 5 esta semana");
  expect(fila).toHaveTextContent("Faltan 4 · quedan 3 días");
  expect(await filaDe("Marcos Vega")).toHaveTextContent("0 de 4 esta semana");
});

it("Ver todos los clientes también quita el filtro de pagos después de una búsqueda vacía", async () => {
  render(
    <MemoryRouter initialEntries={["/clientes"]}>
      <Coach servicio={new ServicioCoach(true)} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
  const pagos = await screen.findByRole("button", { name: "Pagos pendientes 2" });
  fireEvent.click(pagos);
  expect(screen.queryByText("Alicia Rivera")).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("textbox", { name: "Buscar cliente" }), { target: { value: "Alicia" } });
  expect(screen.getByRole("heading", { name: "No encontramos esa persona" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Ver todos los clientes" }));
  expect(screen.getByText("Alicia Rivera")).toBeInTheDocument();
  expect(screen.getByText("Marcos Vega")).toBeInTheDocument();
  expect(pagos).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("textbox", { name: "Buscar cliente" })).toHaveValue("");
});

it("los filtros por estado cuentan y separan a los clientes", async () => {
  render(
    <MemoryRouter initialEntries={["/clientes"]}>
      <Coach servicio={new ServicioCoach(true)} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
  const sinPublicar = await screen.findByRole("button", { name: "Sin publicar 1" });
  expect(screen.getByRole("button", { name: "Todos 3" })).toHaveAttribute("aria-pressed", "true");
  // «Semana completa 0» no se ofrece; vuelve en cuanto alguien completa la semana.
  expect(screen.queryByRole("button", { name: /^Semana completa/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Va tarde|Al día/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Les faltan 2" }));
  expect(screen.getByText("Alicia Rivera")).toBeInTheDocument();
  expect(screen.getByText("Marcos Vega")).toBeInTheDocument();
  expect(screen.queryByText("Nora Díaz")).not.toBeInTheDocument();
  fireEvent.click(sinPublicar);
  expect(sinPublicar).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("Nora Díaz")).toBeInTheDocument();
  expect(screen.queryByText("Alicia Rivera")).not.toBeInTheDocument();
});

it("la fila sólo avisa del pago cuando hay algo que mirar", async () => {
  render(
    <MemoryRouter initialEntries={["/clientes"]}>
      <Coach servicio={new ServicioCoach(true)} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
  // Marcos está en gracia: se avisa. Alicia paga al día: su fila no lleva insignia de pago.
  const marcos = await screen.findByRole("link", { name: /Marcos Vega/ });
  await waitFor(() => expect(marcos.querySelector(".sfm-insignia")).toHaveTextContent("En gracia"));
  const alicia = screen.getByRole("link", { name: /Alicia Rivera/ });
  expect(alicia.querySelector(".sfm-insignia")).toBeNull();
  expect(screen.getByRole("button", { name: "Pagos pendientes 2" })).toBeInTheDocument();
});

it("la lista va primero con lo urgente, y la cabecera no estima porcentajes", async () => {
  render(
    <MemoryRouter initialEntries={["/clientes"]}>
      <Coach servicio={new ServicioCoach(true)} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
  await screen.findByRole("link", { name: /Marcos Vega/ });
  const nombres = screen.getAllByRole("link").map((l) => l.querySelector(".rd-fila-cuerpo > strong")?.textContent).filter(Boolean);
  expect(nombres).toEqual(["Marcos Vega", "Alicia Rivera", "Nora Díaz"]);
  expect(screen.getByRole("heading", { name: "Clientes" }).parentElement).toHaveTextContent(/^Santiago FM · CoachClientes3 clientes$/);
});

it("con la semana hecha dice «Semana completa» y se filtra aparte", async () => {
  const servicio = new ServicioCoach(true);
  const [alicia] = servicio.clientes;
  // Un programa de una sola sesión: la del martes basta.
  const base = planBase(alicia.perfil.id);
  alicia.plan = { ...base, dias: base.dias.slice(0, 1), estado: "publicado", revisado: true };
  render(
    <MemoryRouter initialEntries={["/clientes?estado=completa"]}>
      <Coach servicio={servicio} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
  const fila = await screen.findByRole("link", { name: /Alicia Rivera/ });
  expect(within(fila).getByText("Semana completa")).toHaveClass("rd-estado--verde");
  expect(screen.getByRole("button", { name: "Semana completa 1" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.queryByText("Marcos Vega")).not.toBeInTheDocument();
});
