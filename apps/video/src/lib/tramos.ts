import { type SceneId, SCENES } from "./timeline.ts";

/** Mismo tipo que usa src/separa/Grabacion.tsx. */
export type Tramo = {
  file: "ana" | "luis" | "explorer";
  from: number;
  to: number;
  seconds: number;
  path: string;
  who: "Ana" | "Luis";
};

export type Marks = { ana: Record<string, number>; luis: Record<string, number> };

/** E7 abre con el chat animado (escena WhatsApp) y sigue con la grabación de Luis. */
export const WHATSAPP_S = 4.5;

const secondsOf = (id: SceneId) => SCENES.find((s) => s.id === id)!.seconds;

/** Reparte cada escena grabada (E5–E9) en tramos de los videos de film.mjs, según sus marcas. */
export function tramosPorEscena(m: Marks, durations: { explorer: number; explorerReady?: number }, offerId: string): Record<"E5" | "E6" | "E7" | "E8" | "E9", Tramo[]> {
  const a = m.ana;
  const l = m.luis;
  const acuerdo = `/acuerdo/${offerId}`;
  const e8 = secondsOf("E8");
  const e8Ana = 2.5;
  // El explorador arranca en blanco: se corta desde que la transacción ya se ve.
  const exFrom = (durations.explorerReady ?? 2) + 0.5;
  const e8Explorer = Math.min(4.5, durations.explorer - exFrom - 0.5);
  return {
    E5: [{ file: "ana", who: "Ana", path: "/app", from: a.E5, to: a["E5-usdc"] + 1.2, seconds: secondsOf("E5") }],
    E6: [{ file: "ana", who: "Ana", path: "/app", from: a.E6, to: a["E6-publicada"] + 1, seconds: secondsOf("E6") }],
    E7: [
      {
        file: "luis",
        who: "Luis",
        path: `/oferta/${offerId}`,
        from: l.E7,
        to: l["E7-pacto"] + 1.5,
        seconds: secondsOf("E7") - WHATSAPP_S,
      },
    ],
    E8: [
      { file: "ana", who: "Ana", path: "/app", from: a["E8-reproducir"] - e8Ana - 0.5, to: a["E8-reproducir"] + 0.5, seconds: e8Ana },
      { file: "luis", who: "Luis", path: acuerdo, from: l.E8, to: l["E8-fin"] + 1.5, seconds: e8 - e8Ana - e8Explorer },
      { file: "explorer", who: "Luis", path: "", from: exFrom, to: exFrom + e8Explorer * 1.0, seconds: e8Explorer },
    ],
    E9: [{ file: "ana", who: "Ana", path: "/app", from: a.E9, to: a["E9-cobro"] + 3, seconds: secondsOf("E9") }],
  };
}
