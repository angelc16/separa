import { Video } from "@remotion/media";
import type React from "react";
import { AbsoluteFill, Series, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Tramo } from "../lib/tramos";
import { C, F, clamp } from "./theme";
import { Paper } from "./ui";

const W = 1500;
const H = Math.round((W * 9) / 16);
const BAR = 52;
/**
 * film.mjs graba a 1920×1080, pero Playwright deja la página (1280×720) arriba a la izquierda y rellena
 * el resto de gris: se amplía el video ×1.5 y la ventana recorta solo esa zona.
 */
const CONTENT_SCALE = 1920 / 1280;

/** Ventana de navegador con la URL real y quién la usa; el video grabado va dentro. */
const Ventana: React.FC<{ t: Tramo; domain: string }> = ({ t, domain }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rate = (t.to - t.from) / t.seconds;
  const fast = rate > 1.6;
  const tagIn = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 12 });
  const host = t.file === "explorer" ? "stellar.expert" : domain;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 36 }}>
      <div style={{ width: W, borderRadius: 14, overflow: "hidden", backgroundColor: C.paper, boxShadow: "0 30px 70px rgba(21,23,26,0.22)" }}>
        <div style={{ height: BAR, display: "flex", alignItems: "center", gap: 18, padding: "0 20px", backgroundColor: C.surface }}>
          <div style={{ display: "flex", gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: "rgba(21,23,26,0.18)" }} />
            ))}
          </div>
          <div style={{ flex: 1, height: 32, borderRadius: 8, backgroundColor: C.paper, display: "flex", alignItems: "center", padding: "0 14px", fontFamily: F.mono, fontSize: 18, color: C.muted }}>
            <span style={{ color: C.ink }}>{host}</span>
            {t.file === "explorer" ? "" : t.path}
          </div>
          {fast && <div style={{ fontFamily: F.mono, fontSize: 18, color: C.muted }}>×{Math.round(rate)}</div>}
        </div>
        <div style={{ width: W, height: H, position: "relative", overflow: "hidden", backgroundColor: C.sand }}>
          <Video
            src={staticFile(`grabacion/${t.file}.webm`)}
            trimBefore={Math.round(t.from * fps)}
            playbackRate={rate}
            muted
            objectFit="cover"
            style={{ position: "absolute", left: 0, top: 0, width: W * CONTENT_SCALE, height: H * CONTENT_SCALE }}
          />
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 36 + BAR + 22,
          left: (1920 - W) / 2 - 18,
          padding: "8px 18px",
          borderRadius: 999,
          backgroundColor: t.who === "Ana" ? C.accent : C.ink,
          color: C.sand,
          fontFamily: F.text,
          fontWeight: 600,
          fontSize: 26,
          opacity: interpolate(tagIn, [0, 1], [0, 1], clamp),
          transform: `translateX(${(1 - tagIn) * -20}px)`,
        }}
      >
        {t.who}
      </div>
    </AbsoluteFill>
  );
};

/** Escena grabada: tramos seguidos sobre el fondo de papel. */
export const Grabacion: React.FC<{ tramos: Tramo[]; domain: string }> = ({ tramos, domain }) => {
  const { fps } = useVideoConfig();
  return (
    <Paper>
      <Series>
        {tramos.map((t, i) => (
          <Series.Sequence key={i} durationInFrames={Math.round(t.seconds * fps)} name={`${t.who} ${t.path}`}>
            <Ventana t={t} domain={domain} />
          </Series.Sequence>
        ))}
      </Series>
    </Paper>
  );
};
