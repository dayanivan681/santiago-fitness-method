import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { Coach } from "./Coach";
import { planBase, ServicioCoach } from "./servicio";

afterEach(cleanup);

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
  expect(fila).toHaveTextContent(/\d\/5 esta semana/);
  expect(fila).not.toHaveTextContent("/4 esta semana");
  expect(await filaDe("Marcos Vega")).toHaveTextContent(/\d\/4 esta semana/);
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
