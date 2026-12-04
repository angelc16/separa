import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, clamp } from "../theme";
import { Label, Paper, Reveal, useExit } from "../ui";

// E10 · 13 s. Qué pone Stellar, pieza por pieza, las dos reglas que dan confianza y los IDs para verificarlo.
const T = { title: 4, pieces: 30, rules: 120, ids: 220, exit: 375 };

const PIECES = [
  { name: "Soroban", role: "contrato separa: guarda garantías y liquida" },
  { name: "USDC", role: "garantías y pagos (Stellar Asset Contract)" },
  { name: "Reflector", role: "oráculo del precio USD/PEN" },
  { name: "OpenZeppelin", role: "cuentas con huella (passkeys)" },
];

const IDS = [
  { label: "separa", id: "CDFIHLPTPOILB5UU47G5UWPOOGWGGHTMDGNBFPFV5I4Z2STCIVMMZCBZ" },
  { label: "fx-oracle", id: "CCHFDYCRBKO2GP6OSU7GD6PCYM672KRP2CACJ3PPUMSZ4O2LFHQTNE2M" },
  { label: "USDC (SAC)", id: "CBKSQBC6I3C6PKXIG3SBRXRNZ6S2YI6S3Y3JLWAH2JEQ5EQMGSQT4BBU" },
];

const RULES = [
  "Comisiones: las paga Separa (relayer + fee-bump). Nadie necesita XLM.",
  "Precio: el último antes de cada fecha; descarta los de más de 15 min.",
];

const Piece: React.FC<{ at: number; name: string; role: string }> = ({ at, name, role }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 20], [0, 1], { ...clamp, easing: EASE.object });
  return (
    <div
      style={{
        flex: 1,
        backgroundColor: C.paper,
        borderTop: `8px solid ${C.accent}`,
        borderRadius: "0 0 10px 10px",
        padding: "32px 32px 36px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        opacity: t,
        transform: `translateY(${(1 - t) * 50}px)`,
      }}
    >
      <div style={{ fontFamily: F.display, fontSize: 72, color: C.ink, lineHeight: 1 }}>{name}</div>
      <Label size={38}>{role}</Label>
    </div>
  );
};

export const Stellar: React.FC = () => {
  const frame = useCurrentFrame();
  const exit = useExit(T.exit, 15);
  return (
    <Paper>
      <div style={{ position: "absolute", inset: 0, ...exit }}>
        <div style={{ position: "absolute", left: 160, top: 110 }}>
          <Reveal at={T.title}>
            <div style={{ fontFamily: F.display, fontSize: 96, color: C.ink, lineHeight: 1 }}>Por dentro, todo en Stellar</div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 160, right: 160, top: 245, display: "flex", gap: 28 }}>
          {PIECES.map((p, i) => (
            <Piece key={p.name} at={T.pieces + i * 12} name={p.name} role={p.role} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 160, right: 160, top: 565, display: "flex", flexDirection: "column", gap: 12 }}>
          {RULES.map((r, i) => (
            <Reveal key={r} at={T.rules + i * 18}>
              <div style={{ fontFamily: F.text, fontWeight: 600, fontSize: 40, color: C.ink }}>{r}</div>
            </Reveal>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: 160,
            top: 715,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            opacity: interpolate(frame, [T.ids, T.ids + 15], [0, 1], clamp),
          }}
        >
          <Label size={32}>Contratos en testnet · stellar.expert/explorer/testnet</Label>
          {IDS.map((c) => (
            <div key={c.id} style={{ display: "flex", gap: 28, alignItems: "baseline" }}>
              <span style={{ fontFamily: F.text, fontWeight: 600, fontSize: 32, color: C.ink, width: 230 }}>{c.label}</span>
              <span style={{ fontFamily: F.mono, fontSize: 30, color: C.ink, letterSpacing: "0.01em" }}>{c.id}</span>
            </div>
          ))}
        </div>
      </div>
    </Paper>
  );
};
