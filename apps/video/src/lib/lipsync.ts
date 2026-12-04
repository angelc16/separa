/** Tiempo de cada carácter de la locución, en segundos (alineación de ElevenLabs). */
export type CharTiming = { c: string; s: number; e: number };

/** Mismo formato que `Caption` de @remotion/captions. */
export type Caption = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
};

export type Mouth = "closed" | "small" | "open" | "wide" | "round";

/** Boca sonriente: `w` = media anchura, `o` = apertura 0–1 (unidades del viewBox 64x64). */
export const MOUTH_SHAPES: Record<Mouth, { w: number; o: number }> = {
  closed: { w: 3, o: 0 },
  small: { w: 2.6, o: 0.45 },
  open: { w: 3, o: 1 },
  wide: { w: 3.5, o: 0.6 },
  round: { w: 2.1, o: 0.85 },
};

export function toCaptions(chars: CharTiming[]): Caption[] {
  const out: Caption[] = [];
  let word: CharTiming[] = [];

  const flush = () => {
    if (word.length === 0) return;
    const startMs = Math.round(word[0].s * 1000);
    const endMs = Math.round(word[word.length - 1].e * 1000);
    out.push({
      text: (out.length > 0 ? " " : "") + word.map((w) => w.c).join(""),
      startMs,
      endMs,
      timestampMs: Math.round((startMs + endMs) / 2),
      confidence: null,
    });
    word = [];
  };

  for (const ch of chars) {
    if (/\s/.test(ch.c)) flush();
    else word.push(ch);
  }
  flush();
  return out;
}

export function mouthForChar(c: string): Mouth {
  const l = c
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  if (l === "a") return "open";
  if (l === "e" || l === "i") return "wide";
  if (l === "o" || l === "u") return "round";
  if (l === "m" || l === "b" || l === "p") return "closed";
  if (/^[a-z]$/.test(l)) return "small";
  return "closed";
}

export function mouthAt(chars: CharTiming[], t: number): Mouth {
  const ch = chars.find((x) => t >= x.s && t < x.e);
  return ch ? mouthForChar(ch.c) : "closed";
}
