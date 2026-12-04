import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { loadFont as loadCondensed } from "@remotion/google-fonts/BarlowCondensed";
import { loadFont as loadMono } from "@remotion/google-fonts/GeistMono";
import { Easing } from "remotion";

/** Mismos tokens que apps/web/src/app/globals.css ("quiet instrument": papel, tinta y azul de sello). */
export const C = {
  sand: "#f2f0ea",
  surface: "#e2dfd6",
  paper: "#ffffff",
  ink: "#15171a",
  muted: "#555960",
  accent: "#2747c9",
  accentDeep: "#1b3497",
  good: "#1d6b45",
  loss: "#a3321f",
} as const;

export const F = {
  display: loadCondensed("normal", { weights: ["600"], subsets: ["latin"] }).fontFamily,
  text: loadBarlow("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily,
  mono: loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily,
};

/**
 * Una curva por tipo de elemento (guía §5.3): así cada cosa se mueve distinto y el video no se siente
 * como un solo fade repetido.
 */
export const EASE = {
  /** Titulares: entran por máscara, rápido al inicio y suave al final. */
  headline: Easing.bezier(0.16, 1, 0.3, 1),
  /** Cifras: el contador desacelera fuerte, se lee el número final. */
  figure: Easing.bezier(0.05, 0.7, 0.1, 1),
  /** Objetos (ticket, fichas): movimiento con peso, simétrico. */
  object: Easing.bezier(0.65, 0, 0.35, 1),
  /** Salidas: aceleran hacia afuera. */
  exit: Easing.bezier(0.7, 0, 0.84, 0),
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
