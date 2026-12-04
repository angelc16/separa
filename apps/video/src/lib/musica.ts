import { FPS, SCENES, type SceneId, VOICE_DELAY_S, sceneStart } from "./timeline.ts";

/**
 * Mezcla de la música de fondo (volumen lineal de Remotion). La pista está a -19 LUFS y la voz a
 * -23 LUFS: bajo la voz queda ~12 dB por debajo; en las pausas sube para que se sienta.
 */
export const MIX = { duck: 0.16, open: 0.42, ramp: 0.5, fadeIn: 1 };

/**
 * Pista completa de Mixkit (Stock Music Free License, sin atribución; scripts/musica_mixkit.py).
 * Dura un poco más que el video: se salta el inicio para que su final natural caiga en el cierre.
 */
export const TRACK = { file: "musica/feeling-happy-completa.mp3", seconds: 159.53 };

export type Window = { start: number; end: number };

/** Tramos (en segundos del video) en los que habla la voz de cada escena. */
export function voiceWindows(durationsMs: Record<SceneId, number>): Window[] {
  return SCENES.map((s) => {
    const start = sceneStart(s.id) / FPS + VOICE_DELAY_S;
    return { start, end: start + durationsMs[s.id] / 1000 };
  });
}

/** 1 mientras habla la voz, 0 lejos de ella, con rampas de MIX.ramp antes y después. */
function presence(t: number, windows: Window[]): number {
  let p = 0;
  for (const w of windows) {
    if (t >= w.start && t <= w.end) return 1;
    if (t < w.start && t > w.start - MIX.ramp) p = Math.max(p, 1 - (w.start - t) / MIX.ramp);
    if (t > w.end && t < w.end + MIX.ramp) p = Math.max(p, 1 - (t - w.end) / MIX.ramp);
  }
  return p;
}

/** Volumen de la música en el segundo `t` del video. */
export function musicVolume(t: number, windows: Window[]): number {
  const fade = Math.min(1, Math.max(0, t / MIX.fadeIn));
  const p = presence(t, windows);
  return fade * (MIX.open * (1 - p) + MIX.duck * p);
}
