import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { sesionCompleta } from "../../shared/superseries";
import type { Cambio } from "../../shared/v2/contratos";
import type { EstadoDeAcceso } from "../../shared/v2/suscripcion";
import type { Sesion } from "../dominio/tipos";
import { segunCantidad } from "../logica/plural";
import { pagoPendiente, usePagos } from "../producto/pagos-contexto";
import { InsigniaSuscripcion } from "../producto/SuscripcionCliente";
import { ultimos, type Cliente, type ServicioCoach } from "../producto/servicio";
import { LETRAS_DIA, diasDeLaSemana, fechaLarga, isoLocal } from "./fechas";
import { COLOR_SITUACION, iniciales, type Situacion } from "./situacion";
import { Anillo, Estado, IconoRd, PantallaRd } from "./ui";

/**
 * Pantallas del coach del rediseño (Hoy y Clientes). Leen lo mismo que las
 * actuales —la lista de clientes del servicio— y sólo cambia cómo se pinta.
 */

interface Props {
  clientes: Cliente[];
  borradores: Cambio[];
  base: string;
  listo: boolean;
  servicio: ServicioCoach;
}

/** Sesiones que tocarían a estas alturas de la semana, de lunes (1) a domingo (7). */
function esperadasAHoy(frecuencia: number, ahora = new Date()): number {
  const dia = ((ahora.getDay() + 6) % 7) + 1;
  return Math.floor((frecuencia * dia) / 7);
}

/**
 * Regla del boceto, propuesta para validar con Santiago: «Va tarde» si lleva
 * menos sesiones de las que tocarían a estas alturas de la semana.
 */
function situacionDe(c: Cliente, ahora = new Date()): Situacion {
  if (c.plan.estado !== "publicado") return "sinPublicar";
  const hechas = c.actividad?.semana ?? 0;
  return hechas >= esperadasAHoy(frecuencia(c), ahora) ? "alDia" : "vaTarde";
}

/** Primero quien necesita atención (va tarde, sin publicar) y después el resto, sin perder el orden. */
const PRIORIDAD: Record<Situacion, number> = { vaTarde: 0, sinPublicar: 1, alDia: 2 };
function porAtencion(clientes: readonly Cliente[]): Cliente[] {
  return clientes.map((c, i) => ({ c, i, p: PRIORIDAD[situacionDe(c)] }))
    .sort((a, b) => a.p - b.p || a.i - b.i).map((x) => x.c);
}

function necesitaRevision(c: Cliente): boolean {
  return c.plan.estado !== "publicado" || !c.plan.revisado || !c.plan.dias.length ||
    c.plan.dias.some((d) => !sesionCompleta(d.slots));
}

/** Sesiones por semana del programa publicado (no los días del perfil). */
function frecuencia(c: Cliente): number {
  return Math.max(0, c.plan.dias.length || c.perfil.frecuenciaEntrenamiento || 0);
}

function nombreDia(fechaIso: string): string {
  return new Date(fechaIso + "T12:00:00").toLocaleDateString("es", { weekday: "long" });
}

function detalleUltima(c: Cliente, corto: boolean): string {
  const ultima = c.actividad?.ultima;
  if (!ultima) return "";
  const hoy = isoLocal(new Date());
  const nombre = ultima.prescripcion?.nombre ?? c.plan.dias.find((d) => d.id === ultima.plantillaDiaId)?.nombre ?? "";
  if (ultima.fecha === hoy) return corto ? `hoy ${nombre}`.trim() : `${nombre} hoy`.trim();
  const semana = diasDeLaSemana();
  if (ultima.fecha >= semana[0]!) return corto ? nombreDia(ultima.fecha) : `última el ${nombreDia(ultima.fecha)}`;
  const fecha = new Date(ultima.fecha + "T12:00:00").toLocaleDateString("es", { day: "numeric", month: "short" });
  return corto ? fecha : `última el ${fecha}`;
}

/** Sesiones terminadas por día de esta semana, sumando todos los clientes. */
function useActividadSemanal(servicio: ServicioCoach, clientes: Cliente[]) {
  const [porDia, setPorDia] = useState<number[] | null>(null);
  const clave = clientes.map((c) => `${c.perfil.id}:${c.actividad?.semana ?? 0}:${c.actividad?.ultima?.id ?? ""}`).join("|");
  useEffect(() => {
    let vivo = true;
    const semana = diasDeLaSemana();
    void Promise.all(
      clientes.filter((c) => c.plan.estado === "publicado").map((c) => servicio.cambios(c.perfil.id).catch(() => [] as Cambio[])),
    ).then((listas) => {
      if (!vivo) return;
      const cuenta = semana.map(() => 0);
      for (const cambios of listas)
        for (const s of ultimos(cambios, "entrenamiento").map((x) => x.datos as Sesion)) {
          const i = semana.indexOf(s.fecha);
          if (i >= 0 && s.completadaEn) cuenta[i] += 1;
        }
      setPorDia(cuenta);
    });
    return () => {
      vivo = false;
    };
    // La clave resume lo que cambia la actividad; la lista se recrea en cada refresco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servicio, clave]);
  return porDia;
}

export function HoyCoachRd({ clientes, borradores, base, listo, servicio }: Props) {
  const pagos = usePagos();
  const publicados = clientes.filter((c) => c.plan.estado === "publicado");
  const hechas = publicados.reduce((n, c) => n + (c.actividad?.semana ?? 0), 0);
  const plan = publicados.reduce((n, c) => n + frecuencia(c), 0);
  const esperadas = publicados.reduce((n, c) => n + esperadasAHoy(frecuencia(c)), 0);
  const cumplimiento = esperadas ? Math.min(100, Math.round((hechas / esperadas) * 100)) : 100;
  const pendientes = clientes.filter(necesitaRevision);
  const siguiente = pendientes[0];
  const pagosPendientes = pagos.disponibles
    ? clientes.filter((c) => pagoPendiente(pagos.porCliente.get(c.perfil.id))).length
    : 0;
  const porDia = useActividadSemanal(servicio, clientes);
  const total = porDia?.reduce((a, b) => a + b, 0) ?? 0;
  const maximo = Math.max(1, ...(porDia ?? [0]));
  const hoy = (new Date().getDay() + 6) % 7;

  return (
    <PantallaRd clase="rd-hoy-coach">
      <header className="rd-cabecera rd-cabecera--textura">
        <div>
          <span className="rd-kicker">Santiago FM · Coach</span>
          <h1>Hoy</h1>
          <p>{fechaLarga()}</p>
        </div>
        <Link className="rd-boton-icono" data-tour="nuevo" data-tour-action="abrir-alta" to={`${base}/nuevo`} aria-label="Nuevo cliente"><IconoRd nombre="mas" /></Link>
      </header>

      {listo && !clientes.length ? <VacioCoach base={base} /> : <>
        <section aria-label="Resumen de la semana" className="rd-tarjeta rd-resumen">
          <div>
            <Anillo tamano={84} grosor={8} valor={plan ? hechas / plan : 0} color="#f2f2f0"
              etiqueta={`${hechas} de ${plan} sesiones hechas esta semana`}>
              <span className="rd-cifra-anillo rd-num">{hechas}<small>/{plan}</small></span>
            </Anillo>
            <span className="rd-kicker">Sesiones</span>
          </div>
          <div>
            <Anillo tamano={84} grosor={8} valor={cumplimiento / 100} color="#4cc38a"
              etiqueta={`Al ritmo: ${cumplimiento} por ciento de lo que toca hasta hoy`}>
              <span className="rd-cifra-anillo rd-num">{cumplimiento}<small>%</small></span>
            </Anillo>
            <span className="rd-kicker">Al ritmo</span>
            <small className="rd-base rd-num">{hechas} de {esperadas} hasta hoy</small>
          </div>
          <div>
            <Anillo tamano={84} grosor={8} valor={pendientes.length ? 1 : 0} color="#e8b23a"
              etiqueta={segunCantidad(pendientes.length, "1 programa por revisar", `${pendientes.length} programas por revisar`)}>
              <span className="rd-cifra-anillo rd-num" style={{ fontSize: 28 }}>{pendientes.length}</span>
            </Anillo>
            <span className="rd-kicker">Por revisar</span>
          </div>
        </section>

        {siguiente && (
          <section className="rd-seccion" aria-label="Revisión de programas">
            <h2 className="rd-h2">{segunCantidad(pendientes.length, "Necesita revisión", "Necesitan revisión")}</h2>
            <div className="rd-tarjeta rd-revision">
              <div className="rd-revision-persona">
                <span className="rd-iniciales">{iniciales(siguiente.perfil.nombre)}</span>
                <span className="rd-fila-cuerpo">
                  <strong>{siguiente.perfil.nombre}</strong>
                  <small>
                    {siguiente.plan.estado !== "publicado" ? "Programa nuevo" : !siguiente.plan.revisado ? "Revisión pendiente" : "Sesiones por completar"}
                    {" · "}{segunCantidad(siguiente.plan.dias.length, "1 sesión", `${siguiente.plan.dias.length} sesiones`)}
                  </small>
                </span>
                {siguiente.plan.estado !== "publicado" && <Estado situacion="sinPublicar" pastilla />}
              </div>
              <Link className="rd-principal rd-principal--48" data-tour-action="abrir-cliente" data-tour-client={siguiente.perfil.id} to={`${base}/clientes/${siguiente.perfil.id}`}>Revisar programa</Link>
            </div>
          </section>
        )}

        <section className="rd-tarjeta rd-actividad" aria-label="Actividad de la semana">
          <div className="rd-seccion-titulo">
            <h2 className="rd-h2">Actividad de la semana</h2>
          </div>
          <div className="rd-total">
            <strong className="rd-num">{total}</strong>
            <span>{segunCantidad(total, "sesión registrada por tus clientes", "sesiones registradas por tus clientes")}</span>
          </div>
          <div className="rd-barras" role="img"
            aria-label={`Sesiones por día: ${(porDia ?? []).map((n, i) => `${LETRAS_DIA[i]} ${n}`).join(", ")}`}>
            {(porDia ?? Array(7).fill(0)).map((n, i) => {
              const futuro = i > hoy;
              const clase = futuro || n === 0 ? "rd-vacia" : i === hoy ? "rd-hoy" : "";
              return (
                <div key={i} className={clase}>
                  <span className="rd-num">{futuro ? "–" : n}</span>
                  <i style={{ height: n ? Math.max(8, Math.round((n / maximo) * 88)) : 8 }} />
                </div>
              );
            })}
          </div>
          <div className="rd-dias">{LETRAS_DIA.map((l, i) => <span key={l} className={i === hoy ? "rd-hoy" : ""}>{l}</span>)}</div>
        </section>

        {clientes.length > 0 && (
          <section className="rd-seccion" aria-label="Tus clientes">
            <div className="rd-seccion-titulo">
              <h2 className="rd-h2">Tus clientes</h2>
              <Link className="rd-enlace" to={`${base}/clientes`}>Ver todos</Link>
            </div>
            <div className="rd-lista">
              {porAtencion(clientes).slice(0, 3).map((c) => {
                const situacion = situacionDe(c);
                const f = frecuencia(c);
                const semana = c.actividad?.semana ?? 0;
                const ultima = detalleUltima(c, false);
                return (
                  <Link className="rd-fila" key={c.perfil.id} data-tour-action="abrir-cliente" data-tour-client={c.perfil.id} to={`${base}/clientes/${c.perfil.id}`}>
                    <Anillo tamano={36} grosor={5} valor={situacion === "sinPublicar" || !f ? 0 : semana / f}
                      color={COLOR_SITUACION[situacion]}
                      etiqueta={situacion === "sinPublicar" ? "Sin sesiones todavía" : `${semana} de ${f} sesiones`} />
                    <span className="rd-fila-cuerpo">
                      <strong>{c.perfil.nombre}</strong>
                      <small className="rd-num">
                        {situacion === "sinPublicar" ? "Empieza al publicar su plan"
                          : `${semana} de ${segunCantidad(f, "1 sesión", `${f} sesiones`)}${ultima ? ` · ${ultima}` : ""}`}
                      </small>
                    </span>
                    <Estado situacion={situacion} />
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {pagosPendientes > 0 && (
          <Link className="rd-tarjeta-enlace" to={`${base}/clientes?pagos=pendientes`}>
            <IconoRd nombre="tarjeta" />
            <span>{segunCantidad(pagosPendientes, "1 pago pendiente", `${pagosPendientes} pagos pendientes`)}</span>
            <IconoRd nombre="derecha" size={18} />
          </Link>
        )}

        <Borradores borradores={borradores} base={base} titulo="Continúa donde lo dejaste" />
      </>}
    </PantallaRd>
  );
}

type Filtro = "todos" | Situacion | "pagos";

/**
 * En la fila sólo se avisa del pago cuando hay algo que mirar: un «Al día» de
 * pago en verde se confundía con el «Va tarde» del entrenamiento.
 */
function AvisoDePago({ acceso }: { acceso?: EstadoDeAcceso }) {
  if (!acceso || acceso.estado === "activa" || acceso.estado === "exenta") return null;
  return <InsigniaSuscripcion acceso={acceso} />;
}

export function ClientesRd({ clientes, borradores, base, listo }: Props) {
  const [q, setQ] = useState("");
  const pagos = usePagos();
  const [parametros, setParametros] = useSearchParams();
  const filtro = (parametros.get("pagos") === "pendientes" ? "pagos" : parametros.get("estado") ?? "todos") as Filtro;
  const elegir = (elegido: Filtro) => {
    // Pulsar el filtro activo lo quita, como hacía el chip de pagos.
    const f = elegido === filtro ? "todos" : elegido;
    const siguientes = new URLSearchParams(parametros);
    siguientes.delete("pagos");
    siguientes.delete("estado");
    if (f === "pagos") siguientes.set("pagos", "pendientes");
    else if (f !== "todos") siguientes.set("estado", f);
    setParametros(siguientes, { replace: true });
  };
  const situaciones = useMemo(() => new Map(clientes.map((c) => [c.perfil.id, situacionDe(c)])), [clientes]);
  const cuenta = (s: Situacion) => clientes.filter((c) => situaciones.get(c.perfil.id) === s).length;
  const conPago = clientes.filter((c) => pagoPendiente(pagos.porCliente.get(c.perfil.id)));
  const publicados = clientes.filter((c) => c.plan.estado === "publicado");
  const esperadas = publicados.reduce((n, c) => n + esperadasAHoy(frecuencia(c)), 0);
  const hechas = publicados.reduce((n, c) => n + (c.actividad?.semana ?? 0), 0);
  const medio = esperadas ? Math.min(100, Math.round((hechas / esperadas) * 100)) : 100;
  const termino = q.trim().toLocaleLowerCase("es");
  const visibles = clientes
    .filter((c) => filtro === "todos" ? true : filtro === "pagos"
      ? pagoPendiente(pagos.porCliente.get(c.perfil.id)) : situaciones.get(c.perfil.id) === filtro)
    .filter((c) => c.perfil.nombre.toLocaleLowerCase("es").includes(termino));
  const opciones: [Filtro, string, number][] = [
    ["todos", "Todos", clientes.length],
    ["alDia", "Al día", cuenta("alDia")],
    ["vaTarde", "Va tarde", cuenta("vaTarde")],
    ["sinPublicar", "Sin publicar", cuenta("sinPublicar")],
    ...(pagos.disponibles && conPago.length ? [["pagos", "Pagos pendientes", conPago.length] as [Filtro, string, number]] : []),
  ];

  return (
    <PantallaRd>
      <header className="rd-cabecera rd-cabecera--simple">
        <div>
          <span className="rd-kicker">Santiago FM · Coach</span>
          <h1>Clientes</h1>
          <p className="rd-num">
            {segunCantidad(clientes.length, "1 cliente", `${clientes.length} clientes`)}
            {publicados.length > 0 && ` · ${medio} % de lo que toca hasta hoy`}
          </p>
        </div>
        <Link className="rd-boton-icono" data-tour="nuevo" data-tour-action="abrir-alta" to={`${base}/nuevo`} aria-label="Nuevo cliente"><IconoRd nombre="mas" /></Link>
      </header>

      {listo && !clientes.length ? <VacioCoach base={base} /> : <>
        <label className="rd-buscador">
          <IconoRd nombre="buscar" size={18} />
          <span className="rd-oculto">Buscar cliente</span>
          <input type="text" enterKeyHint="search" data-tour="buscar-cliente" aria-label="Buscar cliente" placeholder="Buscar cliente" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="rd-filtros" role="group" aria-label="Filtrar por estado">
          {opciones.filter(([id, , n]) => id === "todos" || n > 0 || filtro === id).map(([id, texto, n]) => (
            <button key={id} type="button" className="rd-filtro" aria-pressed={filtro === id} onClick={() => elegir(id)}>
              {texto} {n}
            </button>
          ))}
        </div>

        {visibles.length > 0 ? (
          <div className="rd-lista" style={{ marginTop: 16 }}>
            {visibles.map((c) => {
              const situacion = situaciones.get(c.perfil.id)!;
              const f = frecuencia(c);
              const semana = c.actividad?.semana ?? 0;
              const ultima = detalleUltima(c, true);
              return (
                <Link className="rd-fila rd-fila--72" key={c.perfil.id} data-tour-action="abrir-cliente" data-tour-client={c.perfil.id} to={`${base}/clientes/${c.perfil.id}`}>
                  <Anillo tamano={44} grosor={4} valor={situacion === "sinPublicar" || !f ? 0 : semana / f}
                    color={COLOR_SITUACION[situacion]}
                    etiqueta={situacion === "sinPublicar" ? "Sin sesiones todavía" : `Cumplimiento ${Math.round((semana / Math.max(1, f)) * 100)} por ciento`}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{iniciales(c.perfil.nombre)}</span>
                  </Anillo>
                  <span className="rd-fila-cuerpo">
                    <strong>{c.perfil.nombre}</strong>
                    {pagos.disponibles && <AvisoDePago acceso={pagos.porCliente.get(c.perfil.id)?.acceso} />}
                    <small className="rd-num">
                      {situacion === "sinPublicar" ? "Plan por revisar" : `${semana}/${f} esta semana${ultima ? ` · ${ultima}` : ""}`}
                    </small>
                  </span>
                  <Estado situacion={situacion} />
                </Link>
              );
            })}
          </div>
        ) : listo && (
          <div role="status" className="rd-tarjeta rd-muestra" style={{ marginTop: 16 }}>
            <h2 className="rd-h2">No encontramos esa persona</h2>
            <span className="rd-suave">Prueba con otro nombre o vuelve a ver todos tus clientes.</span>
            <button type="button" className="rd-contorno" onClick={() => { setQ(""); elegir("todos"); }}>Ver todos los clientes</button>
          </div>
        )}
        <p className="rd-nota" style={{ marginTop: 12 }}>
          El anillo muestra las sesiones hechas esta semana frente a las del plan.
        </p>
      </>}
      <Borradores borradores={borradores} base={base} titulo={base.startsWith("/demo") ? "Clientes por terminar" : "Onboarding en curso"} />
    </PantallaRd>
  );
}

function VacioCoach({ base }: { base: string }) {
  return (
    <section className="rd-tarjeta rd-vacio" aria-label="Sin clientes">
      <span className="rd-kicker" style={{ alignSelf: "flex-start" }}>Coach · Clientes</span>
      <img src="/rediseno/vacio-coach.jpg" alt="" />
      <h2>Aún no tienes clientes</h2>
      <p>Crea el primero con su nombre, su objetivo y los días que entrena. Después le preparas el plan.</p>
      <Link className="rd-principal" data-tour="nuevo" data-tour-action="abrir-alta" to={`${base}/nuevo`}>Crear cliente</Link>
    </section>
  );
}

function Borradores({ borradores, base, titulo }: { borradores: Cambio[]; base: string; titulo: string }) {
  if (!borradores.length) return null;
  return (
    <section className="rd-seccion" aria-label="Altas en curso">
      <h2 className="rd-h2">{titulo}</h2>
      <div className="rd-lista">
        {borradores.map((c) => {
          const alta = c.datos as { perfil: { nombre: string }; paso: number };
          return (
            <Link className="rd-fila" key={c.id} to={`${base}/nuevo/${c.id}`}>
              <span className="rd-iniciales">{iniciales(alta.perfil.nombre)}</span>
              <span className="rd-fila-cuerpo">
                <strong>{alta.perfil.nombre}</strong>
                <small>{base.startsWith("/demo") ? "Nuevo cliente" : "Onboarding"} · Paso {alta.paso} de 3</small>
              </span>
              <IconoRd nombre="derecha" size={18} />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
