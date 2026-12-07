/**
 * Notas de novedades que ven Santiago (coach) y los clientes la primera vez
 * que abren la app después de una actualización.
 *
 * Cada cambio visible para el coach o los clientes añade aquí una nota nueva,
 * ARRIBA del todo: fecha de publicación, audiencia y 1–3 puntos escritos para
 * quien la lee, sin lenguaje técnico. El dueño aprueba el texto antes de
 * publicar. Un cambio sin nota no muestra aviso.
 */

export type Audiencia = "coach" | "cliente";

export interface Novedad {
  /** Único y estable: el dispositivo recuerda las notas vistas por este id. */
  readonly id: string;
  /** Fecha de publicación, AAAA-MM-DD. */
  readonly fecha: string;
  readonly audiencia: Audiencia;
  readonly titulo: string;
  readonly puntos: readonly string[];
}

/** De la más reciente a la más antigua. */
export const NOVEDADES: readonly Novedad[] = [
  {
    id: "2026-12-07-coach-semana-exacta",
    fecha: "2026-12-07",
    audiencia: "coach",
    titulo: "La semana de cada cliente, en números",
    puntos: [
      "Cada cliente dice cuántas sesiones le faltan y cuántos días le quedan, por ejemplo «Faltan 2 · quedan 3 días». Sale en ámbar si le faltan más sesiones que días.",
      "Cuando hace todas las sesiones de su programa verás «Semana completa». En Clientes puedes filtrar por «Les faltan» o «Semana completa».",
      "La semana va de lunes a domingo con la hora de Puerto Rico, aunque tú o tu cliente estén de viaje.",
    ],
  },
  {
    id: "2026-12-06-cliente-rediseno",
    fecha: "2026-12-06",
    audiencia: "cliente",
    titulo: "Tu app, más clara",
    puntos: [
      "En Hoy ves tu sesión de un vistazo: ejercicios, series, minutos y cómo va tu semana.",
      "Al entrenar tienes a mano lo que levantaste la última vez.",
      "En Progreso aparecen tus logros: tu racha, tus récords y las sesiones completas.",
    ],
  },
  {
    id: "2026-12-06-coach-rediseno",
    fecha: "2026-12-06",
    audiencia: "coach",
    titulo: "Tu panel, renovado",
    puntos: [
      "En Hoy ves de un vistazo cuántas sesiones llevan tus clientes esta semana, quién va al ritmo y qué programas tienes por revisar.",
      "En Clientes filtras con un toque quién va tarde, quién tiene el programa sin publicar y quién tiene pagos pendientes.",
      "La biblioteca muestra cada ejercicio con el color de su músculo, y lo que guardas se aplica al momento.",
    ],
  },
  {
    id: "2026-11-22-cliente-registro-series",
    fecha: "2026-11-22",
    audiencia: "cliente",
    titulo: "Registrar tus series, más fácil",
    puntos: [
      "Al tocar el peso o las reps, lo que escribes sustituye al número anterior. Si un peso parece un error, te preguntamos antes de guardarlo.",
      "Si terminas la sesión con series pendientes, te pedimos que lo confirmes.",
    ],
  },
  {
    id: "2026-11-22-coach-panel-agil",
    fecha: "2026-11-22",
    audiencia: "coach",
    titulo: "Tu panel, más ágil",
    puntos: [
      "En la biblioteca puedes buscar en español o en inglés: «squat» encuentra «Sentadilla con barra».",
      "Al crear un cliente, cada paso empieza arriba, con su título a la vista.",
      "La guía de inicio ya no aparece cada vez que entras; la tienes siempre en Ayuda.",
    ],
  },
  {
    id: "2026-11-20-coach-animacion-video",
    fecha: "2026-11-20",
    audiencia: "coach",
    titulo: "Movimientos en vídeo",
    puntos: [
      "Ahora puedes subir el movimiento de un ejercicio como vídeo corto (MP4): se ve más nítido y carga más rápido.",
    ],
  },
  {
    id: "2026-10-28-cliente-instalar-app",
    fecha: "2026-10-28",
    audiencia: "cliente",
    titulo: "Lleva la app en tu pantalla de inicio",
    puntos: [
      "En Hoy verás cómo añadir Santiago FM a la pantalla de inicio de tu teléfono.",
      "Así entras directo con un toque, sin buscar el enlace.",
    ],
  },
  {
    id: "2026-10-21-coach-laptop",
    fecha: "2026-10-21",
    audiencia: "coach",
    titulo: "Más espacio para trabajar en tu laptop",
    puntos: [
      "Revisa el programa con más ejercicios a la vista.",
      "Guardar, publicar y cambiar de sesión quedan a mano mientras ajustas la rutina.",
    ],
  },
  {
    id: "2026-10-21-coach-revision-sesiones",
    fecha: "2026-10-21",
    audiencia: "coach",
    titulo: "Publicar tu programa, más claro",
    puntos: [
      "Si falta completar una sesión, verás cuál es y podrás ir directamente a revisarla.",
      "Al crear un cliente verás los días que entrena y cuántas sesiones tiene su programa. Tus cambios se conservan mientras lo ajustas.",
    ],
  },
  {
    id: "2026-10-21-coach-borrador-publicado",
    fecha: "2026-10-21",
    audiencia: "coach",
    titulo: "Dos detalles menos",
    puntos: [
      "Al publicar un programa, la ficha deja de ofrecerte retomar ese borrador: lo que contenía ya está con tu cliente.",
      "Si quitas el filtro de pagos pendientes, se queda quitado aunque vuelvas a esa pantalla más tarde.",
    ],
  },
  {
    id: "2026-10-21-coach-hoy",
    fecha: "2026-10-21",
    audiencia: "coach",
    titulo: "Tu panel, más claro",
    puntos: [
      "Hoy te muestra primero el cliente cuyo programa necesita revisión, con un botón directo para revisarlo.",
      "Pagos pendientes, el resumen de la semana y la actividad reciente quedan debajo, sin distraer.",
      "Clientes, ficha, editor y Biblioteca son más compactos, y «Listo» siempre queda visible al ajustar una prescripción.",
    ],
  },
  {
    id: "2026-10-21-cliente-rutina",
    fecha: "2026-10-21",
    audiencia: "cliente",
    titulo: "Tu rutina, más a mano",
    puntos: [
      "Hoy muestra tu sesión en una tarjeta con el botón Comenzar.",
      "Al entrenar, el registro de cada serie queda junto al ejercicio.",
      "Biblioteca, Progreso y Perfil tienen un diseño más limpio.",
    ],
  },
];

/**
 * Un dispositivo sin registro (instalación nueva o primera vez con este aviso)
 * sólo ve la nota más reciente, y únicamente si se publicó en estos días: a
 * quien acaba de llegar no se le enseña un historial que nunca vivió.
 */
export const VENTANA_PRIMERA_VEZ_DIAS = 14;
const DIA_MS = 24 * 60 * 60 * 1000;

/** `vistas` es `null` cuando el dispositivo nunca registró ninguna nota. */
export function novedadesPendientes(
  lista: readonly Novedad[],
  audiencia: Audiencia,
  vistas: ReadonlySet<string> | null,
  hoy: Date,
): Novedad[] {
  const propias = lista.filter((n) => n.audiencia === audiencia);
  if (vistas) return propias.filter((n) => !vistas.has(n.id));
  const [ultima] = propias;
  if (!ultima) return [];
  const antiguedad = hoy.getTime() - new Date(`${ultima.fecha}T00:00:00`).getTime();
  return antiguedad <= VENTANA_PRIMERA_VEZ_DIAS * DIA_MS ? [ultima] : [];
}
