import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { sellerPayout } from "../../lib/fx";
import { C, EASE, F, clamp } from "../theme";
import { Label, LogoMark, Paper, Reveal, useExit, useStamp } from "../ui";

// E4 · 15 s. Ana (vende dólares) y Luis (compra dólares) → garantías → precio → la diferencia va a quien perdió.
const T = { cards: 10, collateral: 150, price: 235, pay: 300, exit: 432 };
const PAY = sellerPayout(1000, 3.7, 3.45);

const Y = 520; // línea central
const ANA_X = 400;
const LUIS_X = 1520;
const MID_X = 960;

const Person: React.FC<{ x: number; at: number; name: string; does: string; fears: string }> = ({
  x,
  at,
  name,
  does,
  fears,
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE.object });
  return (
    <div
      style={{
        position: "absolute",
        left: x - 240,
        top: Y - 150,
        width: 480,
        height: 300,
        boxSizing: "border-box",
        padding: "36px 44px",
        backgroundColor: C.paper,
        borderRadius: 10,
        boxShadow: "0 18px 40px -26px rgba(21,23,26,0.4)",
        opacity: t,
        transform: `translateY(${(1 - t) * 40}px)`,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ fontFamily: F.display, fontSize: 96, lineHeight: 1, color: C.ink }}>{name}</div>
      <div style={{ fontFamily: F.text, fontWeight: 600, fontSize: 44, color: C.ink }}>{does}</div>
      <Label>{fears}</Label>
    </div>
  );
};

/** Ficha que viaja de A a B con la curva de objetos. */
const Chip: React.FC<{
  at: number;
  from: [number, number];
  to: [number, number];
  color: string;
  children: React.ReactNode;
  fadeAtEnd?: boolean;
}> = ({ at, from, to, color, children, fadeAtEnd = true }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 40], [0, 1], { ...clamp, easing: EASE.object });
  const x = interpolate(t, [0, 1], [from[0], to[0]]);
  const y = interpolate(t, [0, 1], [from[1], to[1]]) - Math.sin(t * Math.PI) * 70;
  const opacity = frame < at ? 0 : fadeAtEnd ? interpolate(t, [0.85, 1], [1, 0], clamp) : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        opacity,
        backgroundColor: color,
        color: C.paper,
        fontFamily: F.text,
        fontWeight: 600,
        fontSize: 40,
        padding: "12px 24px",
        borderRadius: 6,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </div>
  );
};

export const Idea: React.FC = () => {
  const frame = useCurrentFrame();
  const exit = useExit(T.exit, 15);
  const contract = interpolate(frame, [T.cards + 30, T.cards + 55], [0, 1], { ...clamp, easing: EASE.object });
  const filled = interpolate(frame, [T.collateral + 34, T.collateral + 44], [0, 1], clamp);
  const priceDrop = interpolate(frame, [T.price, T.price + 30], [0, 1], { ...clamp, easing: EASE.headline });
  const anaWins = useStamp(T.pay + 40);

  return (
    <Paper>
      <div style={{ position: "absolute", inset: 0, ...exit }}>
        <div style={{ position: "absolute", left: 160, top: 100 }}>
          <Reveal at={4}>
            <div style={{ fontFamily: F.display, fontSize: 96, color: C.ink, lineHeight: 1 }}>
              Dos necesidades opuestas, un pacto.
            </div>
          </Reveal>
        </div>

        <Person x={ANA_X} at={T.cards} name="Ana" does="cobra en dólares" fears="teme que el dólar baje" />
        <Person x={LUIS_X} at={T.cards + 12} name="Luis" does="paga en dólares" fears="teme que el dólar suba" />

        {/* Contrato en el centro */}
        <div
          style={{
            position: "absolute",
            left: MID_X - 150,
            top: Y - 130,
            width: 300,
            height: 260,
            backgroundColor: C.ink,
            borderRadius: 10,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            opacity: contract,
            transform: `scale(${0.9 + contract * 0.1})`,
          }}
        >
          <LogoMark size={96} tone="dark" />
          <div style={{ fontFamily: F.text, fontWeight: 600, fontSize: 40, color: C.sand }}>contrato</div>
          <div style={{ display: "flex", gap: 10, opacity: filled }}>
            <div style={{ width: 80, height: 12, background: C.accent, borderRadius: 2 }} />
            <div style={{ width: 80, height: 12, background: C.accent, borderRadius: 2 }} />
          </div>
        </div>

        <Chip at={T.collateral} from={[ANA_X, Y - 150]} to={[MID_X, Y]} color={C.accent}>
          garantía USDC
        </Chip>
        <Chip at={T.collateral + 6} from={[LUIS_X, Y - 150]} to={[MID_X, Y]} color={C.accent}>
          garantía USDC
        </Chip>

        {/* Precio del día que llega del oráculo */}
        <div
          style={{
            position: "absolute",
            left: MID_X,
            top: interpolate(priceDrop, [0, 1], [180, 270]),
            transform: "translateX(-50%)",
            opacity: priceDrop * (1 - interpolate(frame, [T.pay - 4, T.pay + 6], [0, 1], clamp) * 0.6),
            display: "flex",
            alignItems: "baseline",
            gap: 14,
            whiteSpace: "nowrap",
          }}
        >
          <Label size={40}>precio del día</Label>
          <span style={{ fontFamily: F.display, fontSize: 80, color: C.loss, lineHeight: 1 }}>3.45</span>
        </div>

        <Chip at={T.pay} from={[MID_X, Y]} to={[ANA_X, Y + 230]} color={C.good} fadeAtEnd={false}>
          +{PAY.toFixed(2)} USDC
        </Chip>
        <div
          style={{
            position: "absolute",
            left: ANA_X,
            top: Y + 290,
            transform: "translateX(-50%)",
            whiteSpace: "nowrap",
          }}
        >
          <div style={{ opacity: anaWins.opacity }}>
            <Label color={C.good} size={44}>
              recibe la diferencia
            </Label>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: LUIS_X,
            top: Y + 200,
            transform: "translateX(-50%)",
            whiteSpace: "nowrap",
            opacity: interpolate(frame, [T.pay, T.pay + 12], [0, 1], clamp),
          }}
        >
          <Label color={C.loss} size={44}>
            −{PAY.toFixed(2)} USDC de su garantía
          </Label>
        </div>
      </div>
    </Paper>
  );
};
