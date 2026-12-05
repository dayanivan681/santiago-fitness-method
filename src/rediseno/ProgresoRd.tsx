import { Link } from "react-router";
import { useHistorial } from "../aplicacion/useHistorial";
import { GraficaProgreso } from "../componentes/GraficaProgreso";
import type { Repositorio } from "../datos/repositorio";
import { aPesoRegistradoLb } from "../dominio/carga";
import type { Sesion } from "../dominio/tipos";
import { segunCantidad } from "../logica/plural";
import { puntosDeProgreso, resumenDeProgreso } from "../logica/progresoGrafica";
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

/** Sesiones terminadas en los últimos 28 días frente a las que pedía el plan. */
function cumplimientoDelPlan(sesiones: readonly Sesion[], frecuencia: number, ahora = new Date()): number | null {
  if (frecuencia <= 0) return null;
  const desde = new Date(ahora);
  desde.setDate(desde.getDate() - 27);
  const inicio = isoLocal(desde);
  const hechas = sesiones.filter((s) => s.completadaEn && s.fecha >= inicio).length;
  return Math.min(100, Math.round((hechas / (frecuencia * 4)) * 100));
}

export function ResumenProgresoRd({
  repo,
  sesiones,
  frecuencia,
  inicio,
}: {
  repo: Repositorio;
  sesiones: readonly Sesion[];
  frecuencia: number;
  inicio?: string;
}) {
  const { datos, elegirEjercicio } = useHistorial(repo);
  const completas = sesiones.filter((s) => s.completadaEn).length;
  const racha = semanasSeguidas(sesiones);
  const plan = cumplimientoDelPlan(sesiones, frecuencia);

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
  const pesoMejor = mejor && ejercicio ? Math.round(aPesoRegistradoLb(mejor.cargaTotalLb, ejercicio) * 10) / 10 : undefined;
  const semanasGrafica = resumen
    ? Math.max(1, Math.round((Date.parse(resumen.ultimo.fecha) - Date.parse(resumen.primero.fecha)) / (7 * 86400000)))
    : 0;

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
          <strong className="rd-num">{plan ?? "–"}{plan !== null && <small>%</small>}</strong>
          <span>de tu plan · 4 semanas</span>
        </div>
      </section>

      {ejercicio && datos && (
        <section className="rd-tarjeta rd-grafica" aria-label="Tu mejor serie">
          <div className="rd-seccion-titulo" style={{ alignItems: "center" }}>
            <h2 className="rd-h2">{ejercicio.nombre}</h2>
            {datos.entrenados.length > 1 && (
              <select aria-label="Cambiar de ejercicio" value={ejercicio.id} onChange={(e) => elegirEjercicio(e.target.value)}>
                {datos.entrenados.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            )}
          </div>
          {pesoMejor !== undefined && mejor && (
            <div className="rd-mejor">
              <strong className="rd-num">{pesoMejor}</strong>
              <span>{unidad} × {mejor.reps} · tu mejor serie</span>
            </div>
          )}
          {resumen && resumen.diferenciaPeso > 0 && (
            <span className="rd-estado rd-pastilla rd-pastilla--verde rd-subida">
              <IconoRd nombre="sube" size={14} />
              +{resumen.diferenciaPeso} {unidad === "lb/lado" ? "lb" : "lb"} en {segunCantidad(semanasGrafica, "1 semana", `${semanasGrafica} semanas`)}
            </span>
          )}
          <GraficaProgreso key={ejercicio.id} puntos={puntos} />
        </section>
      )}

      <section aria-label="Logros" className="rd-tarjeta rd-logros">
        <h2 className="rd-h2">Logros</h2>
        <div>
          <div className="rd-logro">
            <img src="/rediseno/insignia-racha.png" alt="" />
            <strong>{segunCantidad(racha, "1 semana seguida", `${racha} semanas seguidas`)}</strong>
            <span>Racha</span>
          </div>
          <div className="rd-logro">
            <img src="/rediseno/insignia-record.png" alt="" />
            <strong>{pesoMejor !== undefined ? `${pesoMejor} ${unidad}` : "Sin récord aún"}</strong>
            <span>{ejercicio ? `Récord en ${ejercicio.nombre}` : "Récord"}</span>
          </div>
          <div className="rd-logro">
            <img src="/rediseno/insignia-completa.png" alt="" />
            <strong>{segunCantidad(completas, "1 sesión", `${completas} sesiones`)}</strong>
            <span>Completas</span>
          </div>
        </div>
      </section>
    </>
  );
}
