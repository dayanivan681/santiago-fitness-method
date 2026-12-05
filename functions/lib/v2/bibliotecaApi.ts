import { z } from "zod";
import {
  EjercicioCoachCambio,
  EjercicioCoachNuevo,
  esIdDeEjercicioCoach,
} from "../../../shared/v2/biblioteca";
import type { Contexto } from "../../../shared/v2/contratos";
import {
  actualizarEjercicio,
  claveDeAnimacion,
  claveDeAnimacionGuardada,
  claveDeFoto,
  claveDeFotoGuardada,
  crearEjercicio,
  ejerciciosActivos,
  etiquetaDeBiblioteca,
  guardarClaveDeAnimacion,
  guardarClaveDeFoto,
  quitarClaveDeAnimacion,
  leerEjercicio,
} from "./bibliotecaDatos";
import { ErrorApi } from "./datos";
import { leerAnimacionValidada, leerFotoValidada, rechazarSiDeclaraDemasiado } from "./medios";
import { json, yaLaTiene, type EntornoV2 } from "./seguridad";

const PREFIJO = "/biblioteca";
const CACHE_DE_FOTO = "private, max-age=300";

/**
 * Biblioteca del coach. Los dos roles leen los ejercicios activos y la foto;
 * sólo el coach crea, edita, archiva y sube fotos. Nunca se borra un ejercicio:
 * puede tener historial. Devuelve `null` si la ruta no es de biblioteca.
 */
export async function rutaDeBiblioteca(
  request: Request,
  env: EntornoV2,
  ctx: Contexto,
  ruta: string,
): Promise<Response | null> {
  if (ruta !== PREFIJO && !ruta.startsWith(`${PREFIJO}/`)) return null;
  try {
    return await atender(request, env, ctx, ruta);
  } catch (e) {
    if (e instanceof ErrorApi) return json({ error: e.message }, e.status);
    if (e instanceof z.ZodError) return json({ error: e.issues.map((i) => i.message).join(". ") }, 400);
    throw e;
  }
}

async function atender(request: Request, env: EntornoV2, ctx: Contexto, ruta: string): Promise<Response> {
  const metodo = request.method;
  const [, , id, subruta, ...resto] = ruta.split("/");
  if (resto.length || (subruta !== undefined && subruta !== "foto" && subruta !== "animacion"))
    return json({ error: "Ruta no disponible." }, 404);
  if (id !== undefined && !esIdDeEjercicioCoach(id)) return json({ error: "Ejercicio no disponible." }, 404);

  if (!id && metodo === "GET") return listar(request, env);
  if (id && subruta === "foto" && metodo === "GET") return servirFoto(env, id);
  if (id && subruta === "animacion" && metodo === "GET") return servirAnimacion(request, env, id);

  const permitido =
    (!id && metodo === "POST") ||
    (id && !subruta && metodo === "PATCH") ||
    (id && subruta === "foto" && metodo === "PUT") ||
    (id && subruta === "animacion" && (metodo === "PUT" || metodo === "DELETE"));
  if (!permitido) return json({ error: "Ruta no disponible." }, 404);
  if (ctx.rol !== "coach") return json({ error: "Sólo el coach gestiona la biblioteca." }, 403);

  if (!id) {
    const nuevo = EjercicioCoachNuevo.parse(await request.json());
    const nuevoId = `coach-ej-${crypto.randomUUID()}`;
    await crearEjercicio(env.ACCESO, nuevoId, nuevo, Date.now());
    return json({ ejercicio: await leerEjercicio(env.ACCESO, nuevoId) }, 201);
  }
  if (!(await leerEjercicio(env.ACCESO, id))) return json({ error: "Ejercicio no disponible." }, 404);
  if (subruta === "foto") return subirFoto(request, env, id);
  if (subruta === "animacion") return metodo === "PUT" ? subirAnimacion(request, env, id) : quitarAnimacion(env, id);
  await actualizarEjercicio(env.ACCESO, id, EjercicioCoachCambio.parse(await request.json()), Date.now());
  return json({ ejercicio: await leerEjercicio(env.ACCESO, id) });
}

/** Con ~300 ejercicios y un cliente que pregunta cada minuto, responder 304 ahorra bajar la lista entera. */
async function listar(request: Request, env: EntornoV2): Promise<Response> {
  const etiqueta = await etiquetaDeBiblioteca(env.ACCESO);
  if (yaLaTiene(request, etiqueta))
    return new Response(null, { status: 304, headers: { ETag: etiqueta, "Cache-Control": "no-store" } });
  const respuesta = json({ ejercicios: await ejerciciosActivos(env.ACCESO) });
  respuesta.headers.set("ETag", etiqueta);
  return respuesta;
}

async function servirFoto(env: EntornoV2, id: string): Promise<Response> {
  return servirImagen(env, await claveDeFotoGuardada(env.ACCESO, id), "Foto no disponible");
}

async function servirAnimacion(request: Request, env: EntornoV2, id: string): Promise<Response> {
  return servirImagen(env, await claveDeAnimacionGuardada(env.ACCESO, id), "Animación no disponible", request);
}

/**
 * Con `request` responde a peticiones por rangos: Safari de iOS no reproduce
 * un vídeo sin un 206 a `Range: bytes=0-1`.
 *
 * El rango se valida aquí, con el tamaño real del objeto, antes de pedírselo a
 * R2: R2 lanza con un rango que no cabe o con varios tramos, y eso salía como
 * un 500. Un rango que no cabe da 416; uno ilegible o con varios tramos se
 * ignora y se sirve el objeto entero, como permite la RFC 9110.
 */
async function servirImagen(env: EntornoV2, clave: string | null, noDisponible: string, request?: Request): Promise<Response> {
  if (!env.FOTOS) return json({ error: "El almacenamiento de fotos aún no está habilitado." }, 503);
  if (!clave) return json({ error: noDisponible }, 404);
  const cabeceraRango = request?.headers.get("Range") ?? null;
  let tramo: Tramo | null = null;
  if (cabeceraRango) {
    const meta = await env.FOTOS.head(clave);
    if (!meta) return json({ error: noDisponible }, 404);
    const leido = leerRango(cabeceraRango, meta.size);
    if (leido === "insatisfacible")
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${meta.size}`, "Accept-Ranges": "bytes", "Cache-Control": CACHE_DE_FOTO },
      });
    tramo = leido;
  }
  const objeto = await env.FOTOS.get(
    clave,
    tramo ? { range: { offset: tramo.inicio, length: tramo.fin - tramo.inicio + 1 } } : undefined,
  );
  if (!objeto) return json({ error: noDisponible }, 404);
  const cabeceras = new Headers({
    "Content-Type": objeto.httpMetadata?.contentType ?? "application/octet-stream",
    "Cache-Control": CACHE_DE_FOTO,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'",
  });
  if (request) cabeceras.set("Accept-Ranges", "bytes");
  if (!tramo) return new Response(objeto.body, { headers: cabeceras });
  cabeceras.set("Content-Range", `bytes ${tramo.inicio}-${tramo.fin}/${objeto.size}`);
  cabeceras.set("Content-Length", String(tramo.fin - tramo.inicio + 1));
  return new Response(objeto.body, { status: 206, headers: cabeceras });
}

export interface Tramo {
  readonly inicio: number;
  readonly fin: number;
}

/**
 * Lee una cabecera `Range` contra un objeto de `total` bytes.
 * - `Tramo`: un único rango que cabe (el final se recorta al tamaño).
 * - `null`: no es de bytes, es ilegible o trae varios tramos; se sirve entero.
 * - `"insatisfacible"`: empieza en o después del final, o es un sufijo vacío.
 */
export function leerRango(cabecera: string, total: number): Tramo | "insatisfacible" | null {
  const valor = cabecera.trim();
  if (!/^bytes=/i.test(valor) || valor.includes(",")) return null;
  const m = /^bytes=\s*(\d*)\s*-\s*(\d*)\s*$/i.exec(valor);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") {
    const sufijo = Number(m[2]);
    if (sufijo === 0 || total <= 0) return "insatisfacible";
    return { inicio: Math.max(0, total - sufijo), fin: total - 1 };
  }
  const inicio = Number(m[1]);
  const finPedido = m[2] === "" ? null : Number(m[2]);
  if (finPedido !== null && finPedido < inicio) return null;
  if (inicio >= total) return "insatisfacible";
  return { inicio, fin: Math.min(finPedido ?? total - 1, total - 1) };
}

async function subirFoto(request: Request, env: EntornoV2, id: string): Promise<Response> {
  if (!env.FOTOS) return json({ error: "El almacenamiento de fotos aún no está habilitado." }, 503);
  rechazarSiDeclaraDemasiado(request);
  const { bytes, mime } = await leerFotoValidada(request);
  await env.FOTOS.put(claveDeFoto(id), bytes, { httpMetadata: { contentType: mime } });
  await guardarClaveDeFoto(env.ACCESO, id, Date.now());
  return json({ ejercicio: await leerEjercicio(env.ACCESO, id) });
}

/** La animación (GIF o MP4) se reproduce sólo en la ficha; listas y miniaturas siguen con la foto fija. */
async function subirAnimacion(request: Request, env: EntornoV2, id: string): Promise<Response> {
  if (!env.FOTOS) return json({ error: "El almacenamiento de fotos aún no está habilitado." }, 503);
  rechazarSiDeclaraDemasiado(request);
  const { bytes, mime } = await leerAnimacionValidada(request);
  const clave = claveDeAnimacion(id, mime === "video/mp4" ? "mp4" : "gif");
  const anterior = await claveDeAnimacionGuardada(env.ACCESO, id);
  await env.FOTOS.put(clave, bytes, { httpMetadata: { contentType: mime } });
  await guardarClaveDeAnimacion(env.ACCESO, id, Date.now(), clave);
  // Un GIF sustituido por un MP4 (o al revés) no debe quedar huérfano en R2.
  if (anterior && anterior !== clave) await env.FOTOS.delete(anterior);
  return json({ ejercicio: await leerEjercicio(env.ACCESO, id) });
}

async function quitarAnimacion(env: EntornoV2, id: string): Promise<Response> {
  if (!env.FOTOS) return json({ error: "El almacenamiento de fotos aún no está habilitado." }, 503);
  const clave = await claveDeAnimacionGuardada(env.ACCESO, id);
  if (clave) await env.FOTOS.delete(clave);
  await quitarClaveDeAnimacion(env.ACCESO, id, Date.now());
  return json({ ejercicio: await leerEjercicio(env.ACCESO, id) });
}
