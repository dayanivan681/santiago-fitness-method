/**
 * Datos de uso del boceto para STAGING (nunca producción).
 *
 * Cinco clientes sintéticos con ocho semanas de historial, para que el dueño
 * vea el uso final antes de desplegar. Todo es puro y determinista para una
 * fecha dada: las fechas se calculan desde el día en que se ejecuta, en el
 * calendario de Puerto Rico, así la semana en curso siempre tiene actividad y
 * el script se puede repetir.
 *
 * Lo escribe `scripts/staging-datos-boceto.mjs`, que valida cada documento con
 * los esquemas de `shared/v2/contratos.ts` antes de tocar la base.
 */
import { PLANTILLAS_BASE } from "../../shared/plantillas-base";
import { BIBLIOTECA_INICIAL } from "../datos/semilla/biblioteca";
import { fechaEnPuertoRico, indiceDelDia, lunesDe, sumarDias } from "../../shared/calendario";

export const PREFIJO_BOCETO = "boceto-";

/**
 * Cómo entrena en la semana en curso:
 * - constante: los días de su plan (lunes, martes, jueves y viernes);
 * - adelantada: de lunes a jueves seguidos, y completa la semana el jueves;
 * - irregular: falla alguna semana y esta aún no ha entrenado; a partir del
 *   viernes le faltan más sesiones que días;
 * - sinPublicar: su programa no está publicado.
 */
type Ritmo = "constante" | "adelantada" | "irregular" | "sinPublicar";

interface Persona {
  readonly id: string;
  readonly nombre: string;
  readonly email: string;
  readonly sexo: "femenino" | "masculino";
  readonly objetivo: string;
  readonly ritmo: Ritmo;
  /** Semanas de historial antes de la actual. */
  readonly semanas: number;
  /** Multiplica las cargas base: cada persona mueve pesos distintos. */
  readonly fuerza: number;
  /** Puede entrar con email y contraseña (sólo Alicia). */
  readonly conClave: boolean;
  readonly pago: "activa" | "gracia" | "sinSuscripcion";
  /** Hoy entrena todavía: no se le adelanta la sesión del día. */
  readonly libreHoy: boolean;
}

export const PERSONAS: readonly Persona[] = [
  { id: "boceto-alicia", nombre: "Alicia Rivera", email: "alicia.rivera@example.test", sexo: "femenino", objetivo: "Ganar fuerza en las piernas", ritmo: "constante", semanas: 8, fuerza: 1, conClave: true, pago: "activa", libreHoy: true },
  { id: "boceto-lucia", nombre: "Lucía Paredes", email: "lucia.paredes@example.test", sexo: "femenino", objetivo: "Constancia y técnica", ritmo: "adelantada", semanas: 8, fuerza: 0.8, conClave: false, pago: "activa", libreHoy: false },
  { id: "boceto-andres", nombre: "Andrés Molina", email: "andres.molina@example.test", sexo: "masculino", objetivo: "Ganar masa muscular", ritmo: "constante", semanas: 6, fuerza: 1.25, conClave: false, pago: "activa", libreHoy: false },
  { id: "boceto-marcos", nombre: "Marcos Vega", email: "marcos.vega@example.test", sexo: "masculino", objetivo: "Volver a entrenar", ritmo: "irregular", semanas: 8, fuerza: 1.1, conClave: false, pago: "gracia", libreHoy: false },
  { id: "boceto-nora", nombre: "Nora Díaz", email: "nora.diaz@example.test", sexo: "femenino", objetivo: "Empezar con buena base", ritmo: "sinPublicar", semanas: 0, fuerza: 0.7, conClave: false, pago: "sinSuscripcion", libreHoy: false },
];

/** Carga de arranque (lb, en la unidad que se registra) del ejercicio en la semana 0. */
const CARGA_INICIAL: Readonly<Record<string, number>> = {
  "sentadilla-barra": 120,
  "press-banca-15-smith": 20,
  "press-inclinado-convergente": 70,
  "lat-pulldown-maquina": 90,
  "hip-thrust-barra": 90,
  "elevacion-lateral-mancuernas": 12.5,
  prensa: 90,
  "curl-femoral-tumbado": 60,
  "patada-gluteo-polea": 30,
  "elevacion-talones-pie": 100,
  "remo-barra": 45,
  "press-pecho-convergente": 80,
  "jalon-agarre-cerrado": 85,
  "curl-mancuernas": 20,
  "extension-triceps-polea": 35,
  "peso-muerto-rumano": 65,
  "hack-squat": 70,
  "extension-cuadriceps": 70,
  "elevacion-talones-sentado": 70,
};

/** Lunes (0), martes (1), jueves (3) y viernes (4): Upper A, Lower A, Upper B, Lower B. */
const DIAS_DE_ENTRENO = [0, 1, 3, 4] as const;

/** Redondea al incremento del equipo, con coma flotante limpia. */
function aIncremento(valor: number, incremento: number): number {
  return Math.round(Math.max(incremento, Math.round(valor / incremento) * incremento) * 100) / 100;
}

/** Pseudoaleatorio determinista: misma fecha, mismos datos. */
function semilla(texto: string): () => number {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export interface DocumentoBoceto {
  readonly tipo: "perfil" | "plan" | "entrenamiento" | "serie";
  readonly id: string;
  readonly datos: unknown;
}

export interface ClienteBoceto {
  readonly persona: Persona;
  readonly documentos: readonly DocumentoBoceto[];
  readonly sesiones: number;
  readonly series: number;
}

/** Días de esta semana (0 = lunes) en que ya entrenó, según su ritmo. */
function diasDeEstaSemana(persona: Persona, indiceHoy: number): number[] {
  if (persona.ritmo === "adelantada") return [0, 1, 2, 3].filter((d) => d <= indiceHoy);
  if (persona.ritmo !== "constante") return [];
  return DIAS_DE_ENTRENO.filter((d) => (persona.libreHoy ? d < indiceHoy : d <= indiceHoy));
}

export function generarDatosBoceto(ahora: Date): ClienteBoceto[] {
  const catalogo = new Map(BIBLIOTECA_INICIAL.map((e) => [e.id, e]));
  const hoyIso = fechaEnPuertoRico(ahora);
  const lunes = lunesDe(hoyIso);
  const indiceHoy = indiceDelDia(hoyIso);

  return PERSONAS.map((persona) => {
    const azar = semilla(`${persona.id}:${hoyIso}`);
    const dias = PLANTILLAS_BASE.map((d) => ({
      id: `${persona.id}-${d.slug}`,
      participanteId: persona.id,
      nombre: d.nombre,
      orden: d.orden,
      slots: d.slots.map((s) => ({ ...s })),
    }));
    const perfil = {
      id: persona.id,
      nombre: persona.nombre,
      sexo: persona.sexo,
      edad: null,
      estaturaCm: null,
      pesoCorporalLb: null,
      objetivo: persona.objetivo,
      frecuenciaEntrenamiento: 4,
      limitaciones: "",
      notas: "Cliente sintético de staging para ver el boceto con datos de uso.",
      ejerciciosEvitados: [],
    };
    const publicado = persona.ritmo !== "sinPublicar";
    const plan = { id: "programa", estado: publicado ? "publicado" : "borrador", revisado: publicado, dias };
    const documentos: DocumentoBoceto[] = [
      { tipo: "perfil", id: persona.id, datos: perfil },
      { tipo: "plan", id: "programa", datos: plan },
    ];
    if (!publicado) return { persona, documentos, sesiones: 0, series: 0 };

    const cargas = Object.fromEntries(
      [...new Set(dias.flatMap((d) => d.slots.map((s) => s.ejercicioId)))].map((id) => {
        const e = catalogo.get(id)!;
        return [id, {
          tipoCarga: e.tipoCarga,
          incrementoMinimoLb: e.incrementoMinimoLb,
          ...(e.pesoBaseMaquinaLb === undefined ? {} : { pesoBaseMaquinaLb: e.pesoBaseMaquinaLb }),
        }];
      }),
    );

    // Fechas: semanas anteriores completas (con algún fallo) y la semana en curso según el ritmo.
    const fechas: { fecha: string; dia: (typeof dias)[number]; semana: number }[] = [];
    for (let k = persona.semanas; k >= 1; k--) {
      const inicio = sumarDias(lunes, -7 * k);
      DIAS_DE_ENTRENO.forEach((offset, i) => {
        // Marcos falla una sesión de cada tres semanas; el resto, alguna suelta.
        const falla = persona.ritmo === "irregular" ? k % 3 === 0 && i === 3 : azar() < 0.06;
        if (!falla) fechas.push({ fecha: sumarDias(inicio, offset), dia: dias[i]!, semana: persona.semanas - k });
      });
    }
    diasDeEstaSemana(persona, indiceHoy).forEach((offset, i) => {
      fechas.push({ fecha: sumarDias(lunes, offset), dia: dias[i % dias.length]!, semana: persona.semanas });
    });

    let sesiones = 0, series = 0;
    // Una sesión antigua de Alicia queda a medias (14 de 16 series: «88 %»).
    const aMedias = persona.id === "boceto-alicia" ? fechas.length - 6 : -1;
    fechas.forEach(({ fecha: fechaIso, dia, semana }, n) => {
      const sesionId = `${persona.id}-s-${fechaIso}`;
      // Empieza a las 6 de la tarde de Puerto Rico y unos minutos.
      const minuto = String(Math.floor(azar() * 30)).padStart(2, "0");
      let reloj = new Date(`${fechaIso}T18:${minuto}:00-04:00`).getTime();
      const recortar = n === aMedias ? 2 : 0;
      const objetivo = dia.slots.reduce((t, s) => t + s.seriesObjetivo, 0);
      let hechas = 0;
      for (const slot of dia.slots) {
        const carga = cargas[slot.ejercicioId]!;
        const base = (CARGA_INICIAL[slot.ejercicioId] ?? 50) * persona.fuerza;
        // Progresión lineal: la sentadilla de Alicia pasa de ~120 a ~145 lb/lado en 8 semanas.
        const progreso = slot.ejercicioId === "sentadilla-barra" ? 25 / 8 : base * 0.02;
        const peso = aIncremento(base + progreso * semana, carga.incrementoMinimoLb);
        for (let numero = 1; numero <= slot.seriesObjetivo; numero++) {
          if (hechas >= objetivo - recortar) break;
          hechas++;
          reloj += (slot.descansoSegundos / 60 + 1.2 + azar()) * 60000;
          const reps = Math.max(slot.repMin, Math.min(slot.repMax, slot.repMax - Math.floor(azar() * 3) - (numero > 2 ? 1 : 0)));
          documentos.push({
            tipo: "serie",
            id: `${sesionId}-${slot.orden}-${numero}`,
            datos: {
              id: `${sesionId}-${slot.orden}-${numero}`,
              sesionId,
              ejercicioId: slot.ejercicioId,
              numeroSerie: numero,
              pesoRegistradoLb: peso,
              repsRealizadas: reps,
              rir: 1 + Math.floor(azar() * 3),
              instante: new Date(reloj).toISOString(),
              carga,
            },
          });
          series++;
        }
      }
      documentos.push({
        tipo: "entrenamiento",
        id: sesionId,
        datos: {
          id: sesionId,
          participanteId: persona.id,
          plantillaDiaId: dia.id,
          fecha: fechaIso,
          completadaEn: new Date(reloj + 3 * 60000).toISOString(),
          prescripcion: dia,
          cargas,
          planRevision: 1,
          procedencia: "app",
        },
      });
      sesiones++;
    });
    return { persona, documentos, sesiones, series };
  });
}
