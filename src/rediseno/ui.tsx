import type { ReactNode } from "react";
import "./rediseno.css";
import { textoDeSemana, tonoDeSemana, type Semana } from "./situacion";
import type { Musculo } from "../dominio/tipos";
import { NOMBRE_MUSCULO } from "../dominio/etiquetas";
import { GRUPO_DE_MUSCULO } from "./musculos";

/** Contenedor de toda pantalla del rediseño: sólo aquí aplica `rediseno.css`. */
export function PantallaRd({ children, etiqueta, clase }: { children: ReactNode; etiqueta?: string; clase?: string }) {
  return <div className={clase ? `sfm-rd ${clase}` : "sfm-rd"} data-rediseno="" aria-label={etiqueta}>{children}</div>;
}

export function Anillo({
  tamano,
  grosor,
  valor,
  color,
  etiqueta,
  redondeado = true,
  children,
}: {
  tamano: number;
  grosor: number;
  /** De 0 a 1. */
  valor: number;
  color: string;
  etiqueta: string;
  redondeado?: boolean;
  children?: ReactNode;
}) {
  const r = (tamano - grosor) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, valor));
  return (
    <span className="rd-anillo" style={{ width: tamano, height: tamano }}>
      <svg width={tamano} height={tamano} viewBox={`0 0 ${tamano} ${tamano}`} role="img" aria-label={etiqueta}>
        <circle cx={tamano / 2} cy={tamano / 2} r={r} fill="none" stroke="#26282c" strokeWidth={grosor} />
        {v > 0 && (
          <circle
            cx={tamano / 2} cy={tamano / 2} r={r} fill="none" stroke={color} strokeWidth={grosor}
            strokeLinecap={redondeado && v < 1 ? "round" : "butt"}
            strokeDasharray={`${(c * v).toFixed(1)} ${c.toFixed(1)}`}
            transform={`rotate(-90 ${tamano / 2} ${tamano / 2})`}
          />
        )}
      </svg>
      {children && <span>{children}</span>}
    </span>
  );
}

/** Cómo va la semana del cliente, en texto y con su color: el color nunca va solo. */
export function Estado({ semana, pastilla = false }: { semana: Semana; pastilla?: boolean }) {
  const tono = tonoDeSemana(semana);
  const clase = `rd-estado rd-estado--${tono}${pastilla ? ` rd-pastilla${tono === "verde" ? " rd-pastilla--verde" : ""}` : ""}`;
  return (
    <span className={clase}>
      {semana.situacion === "completa" ? <IconoRd nombre="check" size={14} />
        : semana.situacion === "faltan" ? <IconoRd nombre="reloj" size={14} />
          : <IconoRd nombre="alerta" size={14} />}
      {textoDeSemana(semana)}
    </span>
  );
}

const TRAZOS = {
  mas: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12l5 5 9-10" />,
  reloj: <><path d="M12 7v6l3 2" /><circle cx="12" cy="12" r="9" /></>,
  alerta: <><path d="M12 8v5M12 17h.01" /><circle cx="12" cy="12" r="9" /></>,
  buscar: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  tarjeta: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /></>,
  derecha: <path d="M9 6l6 6-6 6" />,
  izquierda: <path d="M15 6l-6 6 6 6" />,
  abajo: <path d="M6 9l6 6 6-6" />,
  lista: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  sube: <path d="M4 16l6-6 4 4 6-7" />,
} as const;

export function IconoRd({ nombre, size = 22 }: { nombre: keyof typeof TRAZOS | "play"; size?: number }) {
  if (nombre === "play")
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>;
  const grueso = nombre === "check" ? 3 : nombre === "reloj" || nombre === "alerta" || nombre === "sube" ? 2.5 : 2;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={grueso}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre]}
    </svg>
  );
}

/** Etiqueta de color del músculo: el tono ayuda a ojear, el nombre es el dato. */
export function EtiquetaMusculo({ musculo }: { musculo: Musculo }) {
  return (
    <span className={`rd-musculo rd-musculo--${GRUPO_DE_MUSCULO[musculo]}`}>
      <span className="rd-musculo__punto" aria-hidden="true" />
      {NOMBRE_MUSCULO[musculo]}
    </span>
  );
}
