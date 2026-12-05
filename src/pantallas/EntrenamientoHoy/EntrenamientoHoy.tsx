/**
 * Hoy: qué toca entrenar y una sola acción para empezar.
 *
 * Guía del proyecto §3 (ya viene cargado), §24 (los 5 ejercicios), §25.
 *
 * Antes esta pantalla ERA el entrenamiento: abría con el primer ejercicio
 * desplegado y sus series listas para guardar, unos cuarenta controles tocables
 * en dos pantallas de scroll. Se entendía después de leerla, no de un vistazo.
 *
 * Ahora responde a una sola pregunta —qué tengo que hacer hoy— y el registro
 * vive en `Entrenamiento`, que es un modo aparte. Lo que se ve aquí es el plan,
 * no el formulario: los ejercicios del día son filas de lectura, sin controles.
 */

import { Esqueleto } from '../../componentes/Esqueleto'
import { useState, type ReactNode } from 'react'
import { useEntrenamiento } from '../../aplicacion/useEntrenamiento'
import { bloquesDe, nombreDeGrupo } from '../../../shared/superseries'
import { HojaEjercicio } from '../Biblioteca/HojaEjercicio'
import type { Ejercicio } from '../../dominio/tipos'
import { repositorio as repositorioPorDefecto } from '../../aplicacion/repositorio'
import type { Repositorio } from '../../datos/repositorio'
import type { Memoria } from '../../aplicacion/memoria'
import { Icono } from '../../producto/ui'
import { LETRAS_DIA, diasDeLaSemana, isoLocal } from '../../rediseno/fechas'
import { IconoRd } from '../../rediseno/ui'
import { useLiveQuery } from '../../nube/eventos'
import { aPesoRegistradoLb } from '../../dominio/carga'

interface Props {
  readonly repositorio?: Repositorio
  /** Día elegido, recordado por `App` mientras dure la pestaña. */
  readonly memoriaDia?: Memoria<string | null>
  /** Entrar al modo entrenamiento. */
  readonly onComenzar?: () => void
  readonly consejo?: ReactNode
}

export function EntrenamientoHoy({
  repositorio = repositorioPorDefecto,
  memoriaDia,
  onComenzar,
  consejo,
}: Props = {}) {
  const { datos, elegirPlantilla, cargando } = useEntrenamiento(repositorio, memoriaDia)
  const [fichaDe, setFichaDe] = useState<Ejercicio | null>(null)

  if (cargando) return <Esqueleto etiqueta="Cargando tu sesión" />
  if (!datos) return <p className="aviso">No hay entrenamiento configurado todavía.</p>

  const { plantilla, plantillas, ejerciciosDelDia, seriesHechas, seriesObjetivo, sesionDeHoy, participante } =
    datos
  // La ficha deja saltar a las variantes equivalentes del día, como en el entrenamiento.
  const bibliotecaDelDia = [
    ...new Map(ejerciciosDelDia.flatMap((e) => e.variantes).map((e) => [e.id, e])).values(),
  ]

  const enCurso = Boolean(sesionDeHoy && !sesionDeHoy.completadaEn)
  const terminada = Boolean(sesionDeHoy?.completadaEn)

  const frecuencia = Math.max(1, participante.frecuenciaEntrenamiento || 1)
  const numeroSesion = Math.min(frecuencia, datos.sesionesSemana + (terminada ? 0 : 1))
  const minutos = Math.round(
    ejerciciosDelDia.reduce((t, e) => t + e.slot.seriesObjetivo * (45 + (e.slot.descansoSegundos || 90)), 0) / 60 / 5,
  ) * 5
  const primero = ejerciciosDelDia[0]?.ejercicio
  const media = primero ? (primero.animacion && primero.formatoAnimacion !== 'mp4' ? primero.animacion : primero.imagen) : undefined

  return (
    <>
      <div className="contenido sfm-today sfm-rd sfm-rd--incrustado">
        <nav className="rd-segmentos" data-dias={plantillas.length} aria-label="Día de entrenamiento">
          {plantillas.map((opcion) => (
            <button
              key={opcion.id}
              type="button"
              aria-pressed={opcion.id === plantilla.id}
              onClick={() => elegirPlantilla(opcion.id)}
            >
              {opcion.nombre}
            </button>
          ))}
        </nav>

        <section className="rd-tarjeta rd-sesion" data-tour="sesion-hoy" aria-labelledby="sesion-hoy-titulo">
          {media && <img className="rd-sesion-media" src={media} alt={`${primero!.nombre} en movimiento`} />}
          <div className="rd-sesion-cuerpo">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="rd-kicker">
                {terminada ? 'Sesión terminada hoy' : `Sesión ${numeroSesion} de ${frecuencia} esta semana`}
              </span>
              <h2 id="sesion-hoy-titulo">{plantilla.nombre}</h2>
            </div>
            {ejerciciosDelDia.length === 0 ? <p className="aviso">
              {plantilla.nombre} todavía no tiene ejercicios definidos. Tu coach está preparando esta sesión.
            </p> : <>
              <div className="rd-cifras" role="group" aria-label={`${ejerciciosDelDia.length} ejercicios · ${seriesObjetivo} series · unos ${minutos} minutos`}>
                <div><strong className="rd-num">{ejerciciosDelDia.length}</strong><span>ejercicios</span></div>
                <div><strong className="rd-num">{seriesObjetivo}</strong><span>series</span></div>
                <div><strong className="rd-num">~{minutos}</strong><span>minutos</span></div>
              </div>
              <button type="button" data-tour="comenzar" className="rd-principal" onClick={onComenzar}>
                <IconoRd nombre="play" size={18} />
                <span>{enCurso ? `Continuar · ${seriesHechas} de ${seriesObjetivo} series`
                  : terminada ? 'Volver al entrenamiento' : 'Comenzar entrenamiento'}</span>
              </button>
            </>}
          </div>
        </section>

        <SemanaDelCliente repositorio={repositorio} participanteId={participante.id}
          hechas={datos.sesionesSemana} frecuencia={participante.frecuenciaEntrenamiento} />

        {ejerciciosDelDia.length > 0 && (
          <>
            {terminada && (
              <p className="rd-aviso">
                Sesión terminada. Lo registrado ya está en el historial.
              </p>
            )}

            <section className="rd-seccion">
            <h2 className="rd-h2">Tu sesión, paso a paso</h2>
            <ol className="rd-lista">
              {bloquesDe(ejerciciosDelDia.map((e) => e.slot)).map((bloque) => {
                const enGrupo = Boolean(bloque.grupo && bloque.indices.length > 1)
                const filas = bloque.indices.map((indice, posicion) => {
                  const ejercicioDelDia = ejerciciosDelDia[indice]
                  const prefijo = enGrupo ? `${bloque.grupo}${posicion + 1} · ` : ''
                  const hechas = ejercicioDelDia.seriesDeHoy.length
                  const ultima = ejercicioDelDia.referencias.ultimaSesion[0]
                  const ultimaRegistrada = ultima
                    ? Math.round(aPesoRegistradoLb(ultima.cargaTotalLb, ejercicioDelDia.ejercicio) * 10) / 10
                    : undefined
                  const siguientePendiente = !terminada && hechas < ejercicioDelDia.slot.seriesObjetivo &&
                    ejerciciosDelDia.findIndex((e) => e.seriesDeHoy.length < e.slot.seriesObjetivo) === indice
                return (
                  <li className="rd-fila" key={ejercicioDelDia.ejercicio.id}>
                    <span className="rd-paso-num rd-num">{String(indice + 1).padStart(2, '0')}</span>
                    {/* Petición del coach: un cuadro al lado de cada ejercicio que el
                        participante toca para ver cómo se hace, antes de empezar. */}
                    <button
                      type="button"
                      className="sfm-exercise-thumb sfm-exercise-thumb--boton"
                      aria-label={`Ver ${ejercicioDelDia.ejercicio.nombre}`}
                      onClick={() => setFichaDe(ejercicioDelDia.ejercicio)}
                    >
                      <img src={ejercicioDelDia.ejercicio.imagen} alt="" loading="lazy"/>
                      <span aria-hidden="true"><Icono nombre="abrir" size={14} /></span>
                    </button>
                    <span className="rd-fila-cuerpo">
                      <strong>{ejercicioDelDia.ejercicio.nombre}</strong>
                      <small className="rd-num">
                        {prefijo}{ejercicioDelDia.slot.seriesObjetivo} series ·{' '}
                        {ejercicioDelDia.slot.repMin}–{ejercicioDelDia.slot.repMax} reps
                        {ultimaRegistrada !== undefined && ` · última vez ${ultimaRegistrada} lb`}
                      </small>
                    </span>
                    {hechas > 0 && (
                      <span className="rd-estado rd-estado--neutro rd-num">
                        {hechas}/{ejercicioDelDia.slot.seriesObjetivo}
                      </span>
                    )}
                    {siguientePendiente && hechas === 0 && <span className="rd-punto" aria-hidden="true" />}
                  </li>
                )
                })
                if (!enGrupo) return filas
                const etiqueta = `${nombreDeGrupo(bloque.indices.length)} ${bloque.grupo}`
                return (
                  <li className="superserie" role="group" aria-label={etiqueta} key={`grupo-${bloque.indices[0]}`}>
                    <span className="superserie__etiqueta">{etiqueta}</span>
                    <ol className="rd-lista rd-lista--grupo">{filas}</ol>
                  </li>
                )
              })}
            </ol>
            </section>
          </>
        )}
        {consejo && <div className="sfm-client-advice">{consejo}</div>}
      </div>
      {fichaDe && (
        <HojaEjercicio
          ejercicio={fichaDe}
          biblioteca={bibliotecaDelDia}
          historial={{ participanteId: participante.id, repositorio }}
          onElegir={setFichaDe}
          onCerrar={() => setFichaDe(null)}
        />
      )}
    </>
  )
}

/** Tu semana: un círculo por día, hechos en verde, hoy marcado y el resto por venir. */
function SemanaDelCliente({ repositorio, participanteId, hechas, frecuencia }: {
  repositorio: Repositorio
  participanteId: string
  hechas: number
  frecuencia: number
}) {
  const sesiones = useLiveQuery(() => repositorio.listarSesiones(participanteId), [repositorio, participanteId])
  const dias = diasDeLaSemana()
  const hoy = isoLocal(new Date())
  const hechosPorDia = new Set((sesiones ?? []).filter((s) => s.completadaEn).map((s) => s.fecha))
  return (
    <section className="rd-tarjeta rd-semana" aria-label="Tu semana">
      <div className="rd-seccion-titulo">
        <h2 className="rd-h2">Tu semana</h2>
        <span className="rd-suave rd-num" style={{ fontSize: 14 }}>{hechas} de {frecuencia} sesiones</span>
      </div>
      <div role="progressbar" aria-label="Sesiones de la semana" aria-valuemin={0}
        aria-valuemax={frecuencia} aria-valuenow={Math.min(hechas, frecuencia)}
        aria-valuetext={`${hechas} de ${frecuencia} sesiones`} className="rd-semana-dias">
        {dias.map((fecha, i) => {
          const hecho = hechosPorDia.has(fecha)
          const esHoy = fecha === hoy
          const clase = hecho ? 'rd-dia rd-dia--hecho' : esHoy ? 'rd-dia rd-dia--hoy' : fecha > hoy ? 'rd-dia rd-dia--futuro' : 'rd-dia'
          return (
            <div key={fecha} className={esHoy ? 'rd-hoy' : ''}>
              <span className={clase}>
                {hecho ? <IconoRd nombre="check" size={16} /> : esHoy ? Number(fecha.slice(8)) : null}
              </span>
              <span>{LETRAS_DIA[i]}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
