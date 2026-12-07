import type { Musculo } from "../dominio/tipos";

/**
 * Etiquetas de músculo del rediseño (idea de la referencia de Dribbble,
 * dentro del design system):
 * - una paleta apagada, un tono por grupo muscular;
 * - lejos del verde de «Semana completa», del ámbar de los avisos y del rojo de la acción
 *   principal: todos los tonos van del cian al rosa, más un gris para el core;
 * - sin degradados: fondo sólido oscuro y texto claro del mismo tono, con
 *   contraste AA (≥ 7:1 sobre su fondo y sobre la tarjeta);
 * - el color nunca va solo: la etiqueta siempre lleva el nombre del músculo.
 */
export type GrupoMuscular = "pecho" | "espalda" | "hombros" | "brazos" | "piernas" | "gluteos" | "core";

export const GRUPO_DE_MUSCULO: Readonly<Record<Musculo, GrupoMuscular>> = {
  pecho: "pecho",
  espalda: "espalda",
  deltoideLateral: "hombros",
  deltoideAnterior: "hombros",
  deltoidePosterior: "hombros",
  biceps: "brazos",
  triceps: "brazos",
  cuadriceps: "piernas",
  femoral: "piernas",
  aductores: "piernas",
  pantorrillas: "piernas",
  gluteos: "gluteos",
  core: "core",
};

/** Texto y fondo de cada grupo (los mismos valores que `rediseno.css`). */
export const COLOR_GRUPO: Readonly<Record<GrupoMuscular, { texto: string; fondo: string }>> = {
  pecho: { texto: "#a8c0dc", fondo: "#222b35" },
  espalda: { texto: "#afa8dc", fondo: "#242235" },
  hombros: { texto: "#caa8dc", fondo: "#2f2235" },
  brazos: { texto: "#dca8d3", fondo: "#352232" },
  piernas: { texto: "#a8d6dc", fondo: "#223335" },
  gluteos: { texto: "#dca8bd", fondo: "#352229" },
  core: { texto: "#c3c5c9", fondo: "#23252a" },
};
