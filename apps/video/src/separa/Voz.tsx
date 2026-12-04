import { Audio } from "@remotion/media";
import type React from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import voz from "../data/voz-escenas.json";
import type { Subtitle } from "../lib/subtitulos";
import { type SceneId, VOICE_DELAY_S } from "../lib/timeline";
import { C, F, clamp } from "./theme";

const VOZ = voz as Record<string, { durationMs: number; subtitles: Subtitle[] }>;

/** Subtítulo de la línea activa, abajo al centro, sobre una placa de tinta. */
const Subtitles: React.FC<{ items: Subtitle[] }> = ({ items }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const cur = items.find((s) => ms >= s.startMs && ms < s.endMs + 120);
  if (!cur) return null;
  const inF = (cur.startMs / 1000) * fps;
  const opacity = interpolate(frame, [inF, inF + 4], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64, pointerEvents: "none" }}>
      <div
        style={{
          opacity,
          maxWidth: 1500,
          padding: "14px 28px",
          borderRadius: 12,
          backgroundColor: "rgba(21,23,26,0.82)",
          color: C.sand,
          fontFamily: F.text,
          fontWeight: 500,
          fontSize: 44,
          lineHeight: 1.25,
          textAlign: "center",
        }}
      >
        {cur.text}
      </div>
    </AbsoluteFill>
  );
};

/** Locución y subtítulos de una escena (generados con `npm run voz -- --escenas`). */
export const Voz: React.FC<{ id: SceneId; subtitles?: boolean }> = ({ id, subtitles = true }) => {
  const { fps } = useVideoConfig();
  const v = VOZ[id];
  if (!v) return null;
  return (
    <Sequence from={Math.round(VOICE_DELAY_S * fps)} name={`Voz ${id}`}>
      <Audio src={staticFile(`voz/${id}.mp3`)} />
      {subtitles && <Subtitles items={v.subtitles} />}
    </Sequence>
  );
};
