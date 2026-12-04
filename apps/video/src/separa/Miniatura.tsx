import type React from "react";
import { AbsoluteFill } from "remotion";
import { C, F } from "./theme";
import { LogoMark, Paper } from "./ui";

/** Miniatura de YouTube: una idea, legible en chico. Fondo de tinta como el hero de la web. */
export const Miniatura: React.FC = () => (
  <Paper tone={C.ink}>
    <AbsoluteFill style={{ padding: "110px 120px", flexDirection: "row", alignItems: "center", gap: 80 }}>
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 210,
            lineHeight: 0.98,
            color: C.sand,
            textTransform: "uppercase",
            letterSpacing: "-0.01em",
          }}
        >
          Fija hoy
          <br />
          tu dólar
        </div>
        <div style={{ marginTop: 44, fontFamily: F.text, fontWeight: 500, fontSize: 56, color: C.sand, opacity: 0.82 }}>
          Suba o baje, tu precio no cambia.
        </div>
        <div style={{ marginTop: 90, display: "flex", alignItems: "center", gap: 22 }}>
          <LogoMark size={76} tone="dark" />
          <span style={{ fontFamily: F.display, fontSize: 64, color: C.sand }}>Separa</span>
          <span style={{ fontFamily: F.text, fontSize: 40, color: C.sand, opacity: 0.6, marginLeft: 12 }}>· en Stellar</span>
        </div>
      </div>

      <div
        style={{
          width: 700,
          backgroundColor: C.paper,
          borderRadius: 10,
          padding: "56px 60px 60px",
          transform: "rotate(3deg)",
          boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
        }}
      >
        <div
          style={{
            display: "inline-block",
            border: `5px solid ${C.accent}`,
            borderRadius: 14,
            padding: "6px 22px",
            fontFamily: F.text,
            fontWeight: 600,
            fontSize: 44,
            color: C.accent,
            transform: "rotate(-4deg)",
          }}
        >
          Separado
        </div>
        <div style={{ marginTop: 26, fontFamily: F.display, fontSize: 200, lineHeight: 0.9, color: C.ink, whiteSpace: "nowrap" }}>S/ 3.70</div>
        <div style={{ marginTop: 14, fontFamily: F.text, fontWeight: 500, fontSize: 48, color: C.muted }}>
          por dólar · 6 meses
        </div>
      </div>
    </AbsoluteFill>
  </Paper>
);
