import { Audio } from "@remotion/media";
import type React from "react";
import { Sequence, Series, staticFile, useVideoConfig } from "remotion";
import voz from "../data/voz-escenas.json";
import grabacion from "../data/grabacion.json";
import { TRACK, musicVolume, voiceWindows } from "../lib/musica";
import { type SceneId, TOTAL_FRAMES, frames } from "../lib/timeline";
import { WHATSAPP_S, tramosPorEscena } from "../lib/tramos";
import { Grabacion } from "./Grabacion";
import { Cierre } from "./scenes/Cierre";
import { Gancho } from "./scenes/Gancho";
import { Idea } from "./scenes/Idea";
import { LoQueFalta } from "./scenes/LoQueFalta";
import { Marca } from "./scenes/Marca";
import { Problema } from "./scenes/Problema";
import { Stellar } from "./scenes/Stellar";
import { WhatsApp } from "./scenes/WhatsApp";
import { Voz } from "./Voz";

export type SeparaVideoProps = { demoUrl: string; repoUrl: string };

const TRAMOS = tramosPorEscena(grabacion.marks, grabacion.durations, grabacion.offerId);
const DOMAIN = grabacion.preview.domain;
const VOICE = voiceWindows(Object.fromEntries(Object.entries(voz).map(([id, v]) => [id, v.durationMs])) as Record<SceneId, number>);

/** Música de fondo: baja bajo la voz, sube en las pausas y su final natural coincide con el cierre. */
const Musica: React.FC = () => {
  const { fps } = useVideoConfig();
  const skip = Math.max(0, Math.round(TRACK.seconds * fps) - TOTAL_FRAMES);
  return <Audio src={staticFile(TRACK.file)} trimBefore={skip} volume={(f) => musicVolume(f / fps, VOICE)} />;
};

/** Escena con su locución y subtítulos encima. */
const Escena: React.FC<{ id: SceneId; name: string; children: React.ReactNode }> = ({ id, children }) => (
  <>
    {children}
    <Voz id={id} />
  </>
);

const E7: React.FC = () => {
  const { fps } = useVideoConfig();
  const chat = Math.round(WHATSAPP_S * fps);
  return (
    <>
      <Sequence durationInFrames={chat} name="Chat (animado)">
        <WhatsApp preview={grabacion.preview} durationInFrames={chat} />
      </Sequence>
      <Sequence from={chat} name="Luis acepta (grabación)">
        <Grabacion tramos={TRAMOS.E7} domain={DOMAIN} />
      </Sequence>
    </>
  );
};

const SCENES: { id: SceneId; name: string; el: (p: SeparaVideoProps) => React.ReactNode }[] = [
  { id: "E1", name: "Gancho", el: () => <Gancho /> },
  { id: "E2", name: "Marca", el: () => <Marca /> },
  { id: "E3", name: "Problema", el: () => <Problema /> },
  { id: "E4", name: "Idea", el: () => <Idea /> },
  { id: "E5", name: "Entrar con huella", el: () => <Grabacion tramos={TRAMOS.E5} domain={DOMAIN} /> },
  { id: "E6", name: "Oferta", el: () => <Grabacion tramos={TRAMOS.E6} domain={DOMAIN} /> },
  { id: "E7", name: "Pacto", el: () => <E7 /> },
  { id: "E8", name: "Liquidación", el: () => <Grabacion tramos={TRAMOS.E8} domain={DOMAIN} /> },
  { id: "E9", name: "Resultado", el: () => <Grabacion tramos={TRAMOS.E9} domain={DOMAIN} /> },
  { id: "E10", name: "Stellar", el: () => <Stellar /> },
  { id: "E11", name: "Lo que falta", el: () => <LoQueFalta /> },
  { id: "E12", name: "Cierre", el: ({ demoUrl, repoUrl }) => <Cierre demoUrl={demoUrl} repoUrl={repoUrl} /> },
];

/** Video de entrega (storyboard v3): gráficos en Remotion, E5–E9 grabados con scripts/film.mjs. */
export const SeparaVideo: React.FC<SeparaVideoProps> = (props) => (
  <>
    <Musica />
    <Series>
      {SCENES.map((s) => (
        <Series.Sequence key={s.id} durationInFrames={frames(s.id)} name={`${s.id} · ${s.name}`}>
          <Escena id={s.id} name={s.name}>
            {s.el(props)}
          </Escena>
        </Series.Sequence>
      ))}
    </Series>
  </>
);
