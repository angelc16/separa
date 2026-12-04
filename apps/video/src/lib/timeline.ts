/** Duraciones del storyboard v3 (apps/video/storyboard.md), ajustadas a la voz real (src/data/voz-escenas.json). */
export const FPS = 30;

/** La voz entra un poco después del corte y deja aire antes del siguiente. */
export const VOICE_DELAY_S = 0.25;
export const VOICE_TAIL_S = 0.4;

export const SCENES = [
  { id: "E1", name: "Gancho", seconds: 17 },
  { id: "E2", name: "Marca", seconds: 3 },
  { id: "E3", name: "Problema", seconds: 11 },
  { id: "E4", name: "Idea", seconds: 15 },
  { id: "E5", name: "Entrar con huella", seconds: 10 },
  { id: "E6", name: "Oferta", seconds: 15 },
  { id: "E7", name: "Pacto", seconds: 14 },
  { id: "E8", name: "Liquidación", seconds: 20 },
  { id: "E9", name: "Resultado", seconds: 16 },
  { id: "E10", name: "Stellar", seconds: 14 },
  { id: "E11", name: "Lo que falta", seconds: 14 },
  { id: "E12", name: "Cierre", seconds: 8 },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];

export const frames = (id: SceneId) => SCENES.find((s) => s.id === id)!.seconds * FPS;

export const sceneStart = (id: SceneId) => {
  let f = 0;
  for (const s of SCENES) {
    if (s.id === id) return f;
    f += s.seconds * FPS;
  }
  throw new Error(`Escena desconocida: ${id}`);
};

export const TOTAL_FRAMES = SCENES.reduce((t, s) => t + s.seconds * FPS, 0);
