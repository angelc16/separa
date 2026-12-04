import type React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { sellerPayout, toSoles } from "../../lib/fx";
import { C, EASE, F, clamp } from "../theme";
import { Figure, Label, Paper, Perforation, Reveal, useExit, useStamp } from "../ui";

// E1 · 14 s. Marcas en frames (30 fps), alineadas con la locución estimada del storyboard.
const T = { who: 6, fixed: 75, market: 165, split: 225, pay: 245, soles: 290, exit: 400 };
const RATE = 3.7;
const PRICE = 3.45;
const NOTIONAL = 1000;
const PAY = sellerPayout(NOTIONAL, RATE, PRICE); // 72.46
const SOLES = Math.round(toSoles(NOTIONAL * (RATE / PRICE - 1), PRICE)); // 250

const HALF_W = 640;
const HALF_H = 380;

const Half: React.FC<{ side: "left" | "right"; children: React.ReactNode; x: number; rot: number }> = ({
  side,
  children,
  x,
  rot,
}) => (
  <div
    style={{
      width: HALF_W,
      height: HALF_H,
      backgroundColor: C.paper,
      borderRadius: side === "left" ? "10px 0 0 10px" : "0 10px 10px 0",
      boxShadow: "0 1px 0 rgba(21,23,26,0.08), 0 18px 40px -24px rgba(21,23,26,0.35)",
      padding: "44px 56px",
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      transform: `translateX(${x}px) rotate(${rot}deg)`,
      transformOrigin: side === "left" ? "100% 50%" : "0% 50%",
    }}
  >
    {children}
  </div>
);

export const Gancho: React.FC = () => {
  const frame = useCurrentFrame();
  const stamp = useStamp(T.fixed);
  const solesStamp = useStamp(T.soles);
  const exit = useExit(T.exit, 15);

  const ticketIn = interpolate(frame, [T.fixed - 20, T.fixed], [0, 1], { ...clamp, easing: EASE.object });
  const split = interpolate(frame, [T.split, T.split + 26], [0, 1], { ...clamp, easing: EASE.object });
  const marketShown = interpolate(frame, [T.market - 8, T.market], [0, 1], clamp);

  return (
    <Paper>
      <AbsoluteFill style={exit}>
        <div style={{ position: "absolute", left: 160, top: 110 }}>
          <Reveal at={T.who}>
            <div style={{ fontFamily: F.display, fontSize: 84, color: C.ink, lineHeight: 1 }}>
              Ana cobra en dólares y gasta en soles.
            </div>
          </Reveal>
        </div>

        {/* El ticket: se parte cuando aparece el pago */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 300,
            display: "flex",
            justifyContent: "center",
            opacity: ticketIn,
            transform: `translateY(${(1 - ticketIn) * 50 - split * 40}px) scale(${1 - split * 0.12})`,
          }}
        >
          <Half side="left" x={-split * 70} rot={-split * 2.5}>
            <Label>Su dólar, fijo por 6 meses</Label>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 250,
                lineHeight: 0.85,
                color: C.accent,
                ...stamp,
                transformOrigin: "20% 60%",
              }}
            >
              {RATE.toFixed(2)}
            </div>
          </Half>
          <div style={{ transform: `translateX(${-split * 70}px)`, opacity: 1 - split }}>
            <Perforation vertical length={HALF_H} color={C.muted} />
          </div>
          <Half side="right" x={split * 70} rot={split * 2.5}>
            <div style={{ opacity: marketShown }}>
              <Label>Un mes después, el mercado</Label>
            </div>
            <div style={{ fontFamily: F.display, fontSize: 250, lineHeight: 0.85, color: C.loss }}>
              <Figure at={T.market} from={RATE} to={PRICE} duration={30} />
            </div>
          </Half>
        </div>

        {/* El pago que sale de la separación */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 670,
            display: "flex",
            justifyContent: "center",
            alignItems: "baseline",
            gap: 56,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
            <span style={{ fontFamily: F.display, fontSize: 168, color: C.good, lineHeight: 1 }}>
              <Figure at={T.pay} from={0} to={PAY} duration={28} prefix="+" />
            </span>
            <span
              style={{
                fontFamily: F.text,
                fontWeight: 600,
                fontSize: 52,
                color: C.good,
                opacity: frame >= T.pay ? 1 : 0,
              }}
            >
              USDC
            </span>
          </div>
          <div style={{ ...solesStamp, transformOrigin: "30% 60%", display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: F.display, fontSize: 168, color: C.ink, lineHeight: 1 }}>= S/ {SOLES}</span>
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 860, textAlign: "center" }}>
          <div style={{ opacity: interpolate(frame, [T.soles + 20, T.soles + 34], [0, 1], clamp) }}>
            <Label size={44}>
              justo lo que perdió: ({RATE.toFixed(2)} − {PRICE.toFixed(2)}) × ${NOTIONAL.toLocaleString("en-US")}
            </Label>
          </div>
        </div>
      </AbsoluteFill>
    </Paper>
  );
};
