import type React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F, clamp } from "../theme";
import { LogoMark, Paper, Reveal } from "../ui";

// E2 · 3 s. Las dos mitades del ticket (Ana y Luis) se juntan: eso es Separa.
export const Marca: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const join = spring({ frame, fps, config: { damping: 15, stiffness: 120 } });
  const word = interpolate(frame, [10, 28], [0, 1], { ...clamp, easing: EASE.headline });

  return (
    <Paper>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 48,
        }}
      >
        <LogoMark size={260} split={1 - join} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 220,
              lineHeight: 0.9,
              color: C.ink,
              clipPath: `inset(0 ${(1 - word) * 100}% 0 0)`,
            }}
          >
            Separa
          </div>
          <Reveal at={24}>
            <div style={{ fontFamily: F.text, fontWeight: 500, fontSize: 52, color: C.muted }}>Tu dólar a precio fijo</div>
          </Reveal>
        </div>
      </div>
    </Paper>
  );
};
