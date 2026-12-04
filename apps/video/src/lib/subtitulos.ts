import type { CharTiming } from "./lipsync.ts";

/** Un subtítulo en pantalla, en ms desde el inicio de la escena. */
export type Subtitle = { text: string; startMs: number; endMs: number };

/** Oraciones terminadas en . ! ? seguidas de espacio (no corta "3.70"). */
export const splitSentences = (text: string) =>
  text
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);

/**
 * Parte una línea en trozos parejos de hasta `max` caracteres sin cortar palabras, y prefiere cortar
 * después de una coma o de dos puntos para no partir la frase.
 */
export function chunkLine(line: string, max: number): string[] {
  if (line.length <= max) return [line];
  const target = line.length / Math.ceil(line.length / max);
  const words = line.split(/\s+/);
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (cur && next.length > max) return [cur, ...chunkLine(words.slice(i).join(" "), max)];
    cur = next;
    const rest = words.slice(i + 1).join(" ");
    if (!rest) break;
    const pause = /[,:;]$/.test(words[i]) && cur.length >= target * 0.6;
    if (pause || cur.length >= target) return [cur, ...chunkLine(rest, max)];
  }
  return [cur];
}

/** Reparte el tramo [startMs, endMs] de una oración entre sus trozos, según su largo. */
function spread(sentence: string, startMs: number, endMs: number, max: number): Subtitle[] {
  const parts = chunkLine(sentence, max);
  const total = parts.reduce((n, p) => n + p.length, 0);
  let t = startMs;
  return parts.map((text, j) => {
    const end = j === parts.length - 1 ? endMs : Math.round(t + ((endMs - startMs) * text.length) / total);
    const s = { text, startMs: t, endMs: end };
    t = end;
    return s;
  });
}

/**
 * Vuelve a partir subtítulos ya generados (agrupa los trozos de cada oración de `show` y los reparte
 * de nuevo), sin otra llamada a la voz.
 */
export function rechunk(subs: Subtitle[], show: string, max = 48): Subtitle[] {
  const out: Subtitle[] = [];
  let i = 0;
  for (const sentence of splitSentences(show)) {
    const first = subs[i];
    let text = "";
    let last = first;
    while (i < subs.length && text.length < sentence.length) {
      last = subs[i];
      text = text ? `${text} ${subs[i].text}` : subs[i].text;
      i++;
    }
    if (!first || text !== sentence) return subs;
    out.push(...spread(sentence, first.startMs, last.endMs, max));
  }
  return out;
}

/**
 * Subtítulos con el texto mostrado (`show`, con cifras) y los tiempos de la voz (`say`, con números en
 * palabras). Ambos deben tener las mismas oraciones; cada una se parte en trozos de hasta `max`
 * caracteres, repartidos en el tiempo de su oración según su largo.
 */
export function sentenceCaptions(say: string, show: string, chars: CharTiming[], max = 48): Subtitle[] {
  const spoken = splitSentences(say);
  const shown = splitSentences(show);
  if (spoken.length !== shown.length) {
    throw new Error(`La voz tiene ${spoken.length} oraciones y el subtítulo ${shown.length}: "${show}"`);
  }
  const alignment = chars.map((c) => c.c).join("");
  const out: Subtitle[] = [];
  let from = 0;
  spoken.forEach((sentence, i) => {
    const at = alignment.indexOf(sentence, from);
    if (at < 0) throw new Error(`No encuentro "${sentence}" en la alineación de la voz`);
    from = at + sentence.length;
    const startMs = Math.round(chars[at].s * 1000);
    const endMs = Math.round(chars[from - 1].e * 1000);
    out.push(...spread(shown[i], startMs, endMs, max));
  });
  return out;
}
