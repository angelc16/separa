import type React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, clamp } from "../theme";
import { Label, LogoMark, Paper, Reveal } from "../ui";

// E12 · 8 s. Marca + dónde probarlo (la demo de un toque no necesita otra persona). Las URLs llegan como props hasta que exista el dominio final.
export const Cierre: React.FC<{ demoUrl: string; repoUrl: string }> = ({ demoUrl, repoUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const join = spring({ frame, fps, config: { damping: 15, stiffness: 120 } });
  const links = interpolate(frame, [70, 86], [0, 1], clamp);
  return (
    <Paper>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 40,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <LogoMark size={180} split={1 - join} />
          <div style={{ fontFamily: F.display, fontSize: 180, color: C.ink, lineHeight: 0.9 }}>Separa</div>
        </div>
        <Reveal at={16}>
          <div style={{ fontFamily: F.text, fontWeight: 500, fontSize: 60, color: C.ink }}>
            Tu dólar a precio fijo, entre personas.
          </div>
        </Reveal>
        <Reveal at={40}>
          <div style={{ fontFamily: F.display, fontSize: 72, color: C.accent, lineHeight: 1 }}>
            Pruébalo en un minuto, sin otra persona.
          </div>
        </Reveal>
        <div style={{ display: "flex", gap: 64, opacity: links, marginTop: 20 }}>
          <Label size={44} color={C.accent}>
            {demoUrl}
          </Label>
          <Label size={44}>{repoUrl}</Label>
        </div>
      </div>
    </Paper>
  );
};
