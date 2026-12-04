import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, clamp } from "../theme";
import { Label, Paper, Perforation, Reveal, useExit } from "../ui";

// E11 · 13 s. Límites dichos de frente y lo que sigue.
const T = { title: 4, rows: [40, 110, 190], next: 280, exit: 375 };

const LIMITS = [
  "Un socio de pago real para Yape y Plin",
  "El precio de tu casa de cambio, no una tasa media",
  "El análisis regulatorio",
];

const Row: React.FC<{ at: number; text: string }> = ({ at, text }) => {
  const frame = useCurrentFrame();
  const mark = interpolate(frame, [at + 4, at + 16], [0, 1], { ...clamp, easing: EASE.object });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
      <div
        style={{
          width: 44,
          height: 44,
          border: `4px solid ${C.ink}`,
          borderRadius: 4,
          transform: `scale(${0.6 + mark * 0.4})`,
          opacity: mark,
          flexShrink: 0,
        }}
      />
      <Reveal at={at}>
        <div style={{ fontFamily: F.text, fontWeight: 500, fontSize: 60, color: C.ink }}>{text}</div>
      </Reveal>
    </div>
  );
};

export const LoQueFalta: React.FC = () => {
  const frame = useCurrentFrame();
  const exit = useExit(T.exit, 15);
  const next = interpolate(frame, [T.next, T.next + 22], [0, 1], { ...clamp, easing: EASE.object });
  return (
    <Paper>
      <div style={{ position: "absolute", inset: 0, ...exit }}>
        <div style={{ position: "absolute", left: 160, top: 110 }}>
          <Reveal at={T.title}>
            <div style={{ fontFamily: F.display, fontSize: 110, color: C.ink, lineHeight: 1 }}>Lo que falta, de frente</div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 160, top: 300, display: "flex", flexDirection: "column", gap: 44 }}>
          {LIMITS.map((l, i) => (
            <Row key={l} at={T.rows[i]} text={l} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 160, top: 690, opacity: next }}>
          <Perforation length={1600} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 160,
            top: 740,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            opacity: next,
            transform: `translateX(${(1 - next) * -40}px)`,
          }}
        >
          <Label size={52}>Lo que sigue</Label>
          <div style={{ fontFamily: F.display, fontSize: 96, color: C.accent, lineHeight: 1 }}>
            un precio que se ajusta según la demanda
          </div>
        </div>
      </div>
    </Paper>
  );
};
