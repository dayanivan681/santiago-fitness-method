import { Link } from "react-router";
import { useHistorial } from "../aplicacion/useHistorial";
import type { Repositorio } from "../datos/repositorio";
import { aPesoRegistradoLb } from "../dominio/carga";
import type { Sesion } from "../dominio/tipos";
import { segunCantidad } from "../logica/plural";
import { sesionCompleta } from "../logica/resumenSesion";
import { useLiveQuery } from "../nube/eventos";
import { escalaDe, puntosDeProgreso, resumenDeProgreso, type PuntoProgreso } from "../logica/progresoGrafica";
import { numero } from "./formato";
import { isoLocal } from "./fechas";
import { IconoRd } from "./ui";

/**
 * Parte de arriba de Progreso en el rediseño: tres cifras, la gráfica del
 * ejercicio elegido y los logros. Todo sale de las sesiones y series que ya
 * guarda la app; no hay logros «guardados» aparte.
 */

/** Lunes (ISO local) de la semana de una fecha ISO. */
function lunesDe(fechaIso: string): string {
  const d = new Date(fechaIso + "T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return isoLocal(d);
}

/**
 * Semanas seguidas con al menos una sesión terminada. La semana en curso no
 * rompe la racha si aún no se ha entrenado: cuenta desde la anterior.
 */
function semanasSeguidas(sesiones: readonly Sesion[], ahora = new Date()): number {
  const semanas = new Set(sesiones.filter((s) => s.completadaEn).map((s) => lunesDe(s.fecha)));
  const cursor = new Date(lunesDe(isoLocal(ahora)) + "T12:00:00");
  if (!semanas.has(isoLocal(cursor))) cursor.setDate(cursor.getDate() - 7);
  let n = 0;
  while (semanas.has(isoLocal(cursor))) {
    n += 1;
    cursor.setDate(cursor.getDate() - 7);
  }
  return n;
}

/** Sesiones terminadas en el mes en curso: una cifra que sólo puede crecer. */
function sesionesDelMes(sesiones: readonly Sesion[], ahora = new Date()): number {
  const mes = isoLocal(ahora).slice(0, 7);
  return sesiones.filter((s) => s.completadaEn && s.fecha.startsWith(mes)).length;
}

export function ResumenProgresoRd({
  repo,
  sesiones,
  inicio,
}: {
  repo: Repositorio;
  sesiones: readonly Sesion[];
  inicio?: string;
}) {
  const { datos, elegirEjercicio } = useHistorial(repo, undefined, "principal");
  const completas = sesiones.filter((s) => s.completadaEn).length;
  // «Completas» sólo cuenta las sesiones con todas sus series: una al 88 % no.
  const claves = sesiones.map((s) => `${s.id}:${s.completadaEn ?? ""}`).join("|");
  const llenas = useLiveQuery(async () => {
    const terminadas = sesiones.filter((s) => s.completadaEn);
    const series = await Promise.all(terminadas.map((s) => repo.listarSeriesDeSesion(s.id)));
    return terminadas.filter((s, i) => sesionCompleta(s, series[i]!)).length;
  }, [repo, claves]);
  const racha = semanasSeguidas(sesiones);
  const delMes = sesionesDelMes(sesiones);

  if (!completas)
    return (
      <section className="rd-tarjeta rd-vacio" aria-label="Sin entrenamientos">
        <span className="rd-kicker" style={{ alignSelf: "flex-start" }}>Tu progreso</span>
        <img src="/rediseno/vacio-cliente.jpg" alt="" />
        <h2>Aún no hay entrenamientos</h2>
        <p>Cuando completes tu primera sesión, aquí verás tu historial y cómo subes de peso.</p>
        {inicio !== undefined && <Link className="rd-secundario" to={inicio || "/"}>Ver mi entrenamiento</Link>}
      </section>
    );

  const ejercicio = datos?.ejercicio;
  const puntos = ejercicio && datos ? puntosDeProgreso(datos.sesiones, ejercicio) : [];
  const resumen = resumenDeProgreso(puntos);
  const mejor = ejercicio && datos?.referencias?.mejor;
  const porLado = ejercicio?.tipoCarga === "porLado";
  const unidad = porLado ? "lb/lado" : "lb";
  const pesoMejor = mejor && ejercicio ? aPesoRegistradoLb(mejor.cargaTotalLb, ejercicio) : undefined;
  const semanasGrafica = resumen
    ? Math.max(1, Math.round((Date.parse(resumen.ultimo.fecha) - Date.parse(resumen.primero.fecha)) / (7 * 86400000)))
    : 0;
  const logros = [
    racha > 0 && { imagen: "insignia-racha", valor: segunCantidad(racha, "1 semana seguida", `${racha} semanas seguidas`), etiqueta: "Racha" },
    pesoMejor !== undefined && ejercicio && { imagen: "insignia-record", valor: `${numero(pesoMejor)} ${unidad}`, etiqueta: `Récord en ${ejercicio.nombre}` },
    !!llenas && { imagen: "insignia-completa", valor: segunCantidad(llenas, "1 sesión", `${llenas} sesiones`), etiqueta: "Completas" },
  ].filter((l): l is { imagen: string; valor: string; etiqueta: string } => Boolean(l));

  return (
    <>
      <section aria-label="Resumen" className="rd-tres">
        <div className="rd-tarjeta">
          <strong className="rd-num">{completas}</strong>
          <span>{segunCantidad(completas, "entrenamiento", "entrenamientos")}</span>
        </div>
        <div className="rd-tarjeta">
          <strong className="rd-num">{racha}</strong>
          <span>{segunCantidad(racha, "semana seguida", "semanas seguidas")}</span>
        </div>
        <div className="rd-tarjeta">
          <strong className="rd-num">{delMes}</strong>
          <span>{segunCantidad(delMes, "sesión este mes", "sesiones este mes")}</span>
        </div>
      </section>

      {ejercicio && datos && (
        <section className="rd-tarjeta rd-grafica" aria-label="Tu mejor serie">
          <div className="rd-seccion-titulo" style={{ alignItems: "center" }}>
            <h2 className="rd-h2">{ejercicio.nombre}</h2>
            {datos.entrenados.length > 1 && (
              <label className="rd-cambiar">
                <span aria-hidden="true">Cambiar</span>
                <IconoRd nombre="abajo" size={14} />
                <select aria-label="Cambiar de ejercicio" value={ejercicio.id} onChange={(e) => elegirEjercicio(e.target.value)}>
                  {datos.entrenados.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
              </label>
            )}
          </div>
          {pesoMejor !== undefined && mejor && (
            <div className="rd-mejor">
              <strong className="rd-num">{numero(pesoMejor)}</strong>
              <span>{unidad} × {mejor.reps} · tu mejor serie</span>
            </div>
          )}
          {resumen && resumen.diferenciaPeso > 0 && (
            <span className="rd-estado rd-pastilla rd-pastilla--verde rd-subida">
              <IconoRd nombre="sube" size={14} />
              +{numero(resumen.diferenciaPeso)} lb en {segunCantidad(semanasGrafica, "1 semana", `${semanasGrafica} semanas`)}
            </span>
          )}
          {puntos.length >= 2
            ? <LineaDeProgreso key={ejercicio.id} puntos={puntos} unidad={unidad} />
            : <p className="rd-nota">La gráfica aparece a partir de la segunda sesión.</p>}
        </section>
      )}

      <section aria-label="Logros" className="rd-tarjeta rd-logros">
        <h2 className="rd-h2">Logros</h2>
        {logros.length ? (
          <div>
            {logros.map((l) => (
              <div className="rd-logro" key={l.imagen}>
                <img src={`/rediseno/${l.imagen}.png`} alt="" />
                <strong>{l.valor}</strong>
                <span>{l.etiqueta}</span>
              </div>
            ))}
          </div>
        ) : <p className="rd-nota">Completa tu primera sesión para ganar tu primer logro.</p>}
      </section>
    </>
  );
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"] as const;

function etiquetaDeFecha(fecha: string, hoy: string): string {
  if (fecha === hoy) return "hoy";
  return MESES[Number(fecha.slice(5, 7)) - 1]!;
}

/**
 * La gráfica del boceto: una línea con la mejor serie de cada sesión, tres
 * guías con su valor y el último punto marcado con un anillo.
 */
export function LineaDeProgreso({ puntos, unidad }: { puntos: readonly PuntoProgreso[]; unidad: string }) {
  const ancho = 326, alto = 150, arriba = 20, abajo = 120, izquierda = 30, derecha = 310;
  const valores = puntos.map((p) => p.pesoLb);
  const paso = Math.max(...valores) - Math.min(...valores) > 30 ? 15 : 5;
  const { min, max } = escalaDe(valores, paso, paso * 2);
  const medio = (min + max) / 2;
  const y = (v: number) => abajo - ((v - min) / Math.max(1, max - min)) * (abajo - arriba);
  const x = (i: number) => puntos.length === 1 ? derecha : izquierda + (i * (derecha - izquierda)) / (puntos.length - 1);
  const hoy = isoLocal(new Date());
  const descripcion = `Mejor serie por sesión: ${puntos.map((p) => `${Number(p.fecha.slice(8))} ${MESES[Number(p.fecha.slice(5, 7)) - 1]} ${numero(p.pesoLb)} ${unidad}`).join(", ")}`;
  return (
    <svg className="rd-linea" viewBox={`0 0 ${ancho} ${alto}`} width="100%" role="img" aria-label={descripcion}>
      {[max, medio, min].map((v) => (
        <g key={v}>
          <line x1="0" y1={y(v)} x2={ancho} y2={y(v)} stroke="#ffffff12" />
          <text x="0" y={y(v) - 6} fill="#a5a6a8" fontSize="11">{numero(v)}</text>
        </g>
      ))}
      <polyline points={puntos.map((p, i) => `${x(i)},${y(p.pesoLb)}`).join(" ")} fill="none" stroke="#f2f2f0"
        strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {puntos.map((p, i) => i === puntos.length - 1
        ? <circle key={i} cx={x(i)} cy={y(p.pesoLb)} r="6" fill="#0b0c0d" stroke="#f2f2f0" strokeWidth="3" />
        : <circle key={i} cx={x(i)} cy={y(p.pesoLb)} r="3.5" fill="#f2f2f0" />)}
      <text x={x(0)} y="142" fill="#a5a6a8" fontSize="11" textAnchor="middle">{etiquetaDeFecha(puntos[0]!.fecha, hoy)}</text>
      <text x={x(puntos.length - 1)} y="142" fill="#a5a6a8" fontSize="11" textAnchor="middle">
        {etiquetaDeFecha(puntos[puntos.length - 1]!.fecha, hoy)}
      </text>
    </svg>
  );
}
