import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import bcrp from "../../data/bcrp-usdpen-2025.json";
import { C, EASE, F, clamp } from "../theme";
import { Label, Paper, Reveal, useExit, useStamp } from "../ui";

// E3 · 11 s. Serie real del BCRP (src/data/bcrp-usdpen-2025.json).
const T = { title: 4, draw: 20, drawEnd: 140, firms: 150, people: 215, exit: 315 };

const W = 1040;
const H = 440;
const MIN = 3.3;
const MAX = 3.8;
const pts = bcrp.points.map((p, i) => ({
  x: (i / (bcrp.points.length - 1)) * W,
  y: H - ((p.value - MIN) / (MAX - MIN)) * H,
  ...p,
}));
const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
const first = pts[0];
const last = pts[pts.length - 1];

const Row: React.FC<{ at: number; who: string; what: string; ok: boolean }> = ({ at, who, what, ok }) => {
  const frame = useCurrentFrame();
  const stamp = useStamp(at + 10);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <Reveal at={at}>
        <div style={{ fontFamily: F.display, fontSize: 84, color: C.ink, lineHeight: 1 }}>{who}</div>
      </Reveal>
      <div
        style={{
          fontFamily: F.text,
          fontWeight: 600,
          fontSize: 48,
          color: ok ? C.good : C.loss,
          ...(ok ? { opacity: interpolate(frame, [at + 10, at + 20], [0, 1], clamp) } : stamp),
          transformOrigin: "0% 50%",
        }}
      >
        {what}
      </div>
    </div>
  );
};

export const Problema: React.FC = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [T.draw, T.drawEnd], [0, 1], { ...clamp, easing: EASE.object });
  const exit = useExit(T.exit, 15);
  const endLabel = interpolate(frame, [T.drawEnd - 6, T.drawEnd + 6], [0, 1], clamp);

  return (
    <Paper>
      <div style={{ position: "absolute", inset: 0, ...exit }}>
        <div style={{ position: "absolute", left: 160, top: 110 }}>
          <Reveal at={T.title}>
            <div style={{ fontFamily: F.display, fontSize: 96, color: C.ink, lineHeight: 1 }}>
              En 2025, el dólar pasó de {first.value.toFixed(2)} a {last.value.toFixed(2)} soles.
            </div>
          </Reveal>
        </div>

        <svg
          width={W + 200}
          height={H + 80}
          style={{ position: "absolute", left: 160, top: 300, overflow: "visible" }}
        >
          <line x1={0} y1={H} x2={W} y2={H} stroke={C.surface} strokeWidth={3} />
          <path
            d={path}
            fill="none"
            stroke={C.ink}
            strokeWidth={7}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - draw}
          />
          <circle cx={first.x} cy={first.y} r={11} fill={C.ink} />
          <text x={first.x} y={first.y - 30} fontFamily={F.display} fontSize={56} fill={C.ink}>
            {first.value.toFixed(2)}
          </text>
          <g opacity={endLabel}>
            <circle cx={last.x} cy={last.y} r={11} fill={C.loss} />
            <text x={last.x + 24} y={last.y + 18} fontFamily={F.display} fontSize={56} fill={C.loss}>
              {last.value.toFixed(2)}
            </text>
          </g>
          <text x={0} y={H + 52} fontFamily={F.text} fontSize={34} fill={C.muted}>
            dic 2024
          </text>
          <text x={W} y={H + 52} fontFamily={F.text} fontSize={34} fill={C.muted} textAnchor="end">
            dic 2025
          </text>
        </svg>

        <div style={{ position: "absolute", left: 1400, top: 330, display: "flex", flexDirection: "column", gap: 64 }}>
          <Row at={T.firms} who="Empresas" what="forward bancario" ok />
          <Row at={T.people} who="Personas" what="nada" ok={false} />
        </div>

        <div style={{ position: "absolute", left: 160, bottom: 170 }}>
          <Label size={30}>Fuente: BCRP, tipo de cambio bancario promedio mensual (serie PN01210PM)</Label>
        </div>
      </div>
    </Paper>
  );
};
