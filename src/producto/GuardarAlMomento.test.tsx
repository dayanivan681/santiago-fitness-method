import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { Coach } from "./Coach";
import { ServicioCoach } from "./servicio";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function abrir(servicio: ServicioCoach, ruta: string) {
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Coach servicio={servicio} base="/demo/coach" preview={vi.fn()} entrenar={vi.fn()} />
    </MemoryRouter>,
  );
}

/** Una promesa que el test resuelve o rechaza cuando quiere. */
function pendiente<T>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: Error) => void;
  const promesa = new Promise<T>((res, rej) => {
    resolver = res;
    rechazar = rej;
  });
  return { promesa, resolver, rechazar };
}

async function prepararPublicacion() {
  const servicio = new ServicioCoach(true);
  const nora = servicio.clientes.at(-1)!;
  abrir(servicio, `/clientes/${nora.perfil.id}`);
  fireEvent.click(await screen.findByRole("button", { name: "Preparar cambios" }));
  return servicio;
}

it("publicar dice «Publicando…» al momento y no se puede pulsar dos veces", async () => {
  const servicio = await prepararPublicacion();
  const guardado = pendiente<Awaited<ReturnType<ServicioCoach["guardar"]>>>();
  const guardar = vi.spyOn(servicio, "guardar").mockReturnValue(guardado.promesa);

  const boton = screen.getByRole("button", { name: /Publicar programa/ });
  fireEvent.click(boton);
  fireEvent.click(boton);

  expect(boton).toHaveTextContent("Publicando…");
  expect(boton).toHaveAttribute("aria-busy", "true");
  expect(boton).toBeDisabled();
  expect(boton).toHaveClass("boton-trabajando");
  expect(guardar).toHaveBeenCalledOnce();
});

it("el éxito sale en cuanto termina el guardado, sin esperar a las recargas", async () => {
  const servicio = await prepararPublicacion();
  const guardado = pendiente<Awaited<ReturnType<ServicioCoach["guardar"]>>>();
  vi.spyOn(servicio, "guardar").mockReturnValue(guardado.promesa);
  // Las recargas posteriores no terminan nunca.
  vi.spyOn(servicio, "cambios").mockReturnValue(new Promise(() => {}));

  fireEvent.click(screen.getByRole("button", { name: /Publicar programa/ }));
  await act(async () => guardado.resolver({} as never));

  expect(screen.getByText("Programa publicado. El cliente lo recibirá automáticamente.")).toBeInTheDocument();
  // Lo publicado se ve ya, sin esperar a la lista nueva.
  expect(screen.getByText("Publicado")).toBeInTheDocument();
});

it("si falla, el botón vuelve a su texto y se ve el error", async () => {
  const servicio = await prepararPublicacion();
  const guardado = pendiente<Awaited<ReturnType<ServicioCoach["guardar"]>>>();
  vi.spyOn(servicio, "guardar").mockReturnValue(guardado.promesa);

  const boton = screen.getByRole("button", { name: /Publicar programa/ });
  fireEvent.click(boton);
  await act(async () => guardado.rechazar(new Error("Sin conexión con el servidor.")));

  expect(boton).toHaveTextContent("Revisado · Publicar programa");
  expect(boton).not.toHaveAttribute("aria-busy", "true");
  expect(screen.getByText("Sin conexión con el servidor.")).toBeInTheDocument();
});

it("guardar borrador dice «Guardando…» mientras espera", async () => {
  const servicio = await prepararPublicacion();
  vi.spyOn(servicio, "guardar").mockReturnValue(new Promise(() => {}));

  const boton = screen.getByRole("button", { name: "Guardar borrador" });
  fireEvent.click(boton);

  expect(boton).toHaveTextContent("Guardando…");
  expect(screen.getByRole("button", { name: /Publicar programa/ })).toBeDisabled();
});

it("guardar perfil dice «Guardando…» y confirma sin esperar a la recarga", async () => {
  const servicio = new ServicioCoach(true);
  const nora = servicio.clientes.at(-1)!;
  abrir(servicio, `/clientes/${nora.perfil.id}`);
  fireEvent.click(await screen.findByRole("button", { name: "Perfil" }));
  fireEvent.click(screen.getByRole("button", { name: "Editar perfil" }));
  const guardado = pendiente<Awaited<ReturnType<ServicioCoach["guardar"]>>>();
  const guardar = vi.spyOn(servicio, "guardar").mockReturnValue(guardado.promesa);
  vi.spyOn(servicio, "cambios").mockReturnValue(new Promise(() => {}));

  const boton = screen.getByRole("button", { name: "Guardar perfil" });
  fireEvent.click(boton);
  fireEvent.click(boton);
  expect(boton).toHaveTextContent("Guardando…");
  expect(guardar).toHaveBeenCalledOnce();

  await act(async () => guardado.resolver({} as never));
  expect(screen.getByText("Perfil guardado.")).toBeInTheDocument();
});
