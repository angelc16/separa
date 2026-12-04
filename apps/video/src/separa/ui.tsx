import type React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F, clamp } from "./theme";

/** Fondo de papel con grano fijo (no animado, para que no "hierva"). */
export const Paper: React.FC<{ children?: React.ReactNode; tone?: string }> = ({ children, tone = C.sand }) => (
  <AbsoluteFill style={{ backgroundColor: tone }}>
    <svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.18, mixBlendMode: "multiply" }}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={7} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
    {children}
  </AbsoluteFill>
);

/** Logo de la web (components/logo.tsx): ticket partido, mitades desfasadas. `split` 0→1 las separa. */
export const LogoMark: React.FC<{ size: number; split?: number; tone?: "light" | "dark" }> = ({
  size,
  split = 0,
  tone = "light",
}) => (
  <svg width={size} height={size} viewBox="0 0 64 64" style={{ overflow: "visible" }}>
    <path fill={C.accent} d="M8 14h21v38H8V35.5l3.5-3.5L8 28.5Z" transform={`translate(${-split * 14} ${split * 4})`} />
    <path
      fill={tone === "dark" ? C.sand : C.ink}
      d="M35 10h21v16.5L52.5 30l3.5 3.5V48H35Z"
      transform={`translate(${split * 14} ${-split * 4})`}
    />
  </svg>
);

/** Texto que entra por máscara (línea por línea), con la curva de titulares. */
export const Reveal: React.FC<{
  at: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  duration?: number;
}> = ({ at, children, style, duration = 18 }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + duration], [0, 1], { ...clamp, easing: EASE.headline });
  return (
    <div style={{ overflow: "hidden", paddingBottom: "0.08em", ...style }}>
      <div style={{ transform: `translateY(${(1 - t) * 110}%)` }}>{children}</div>
    </div>
  );
};

/** Cifra que cuenta de `from` a `to` con la curva de cifras. */
export const Figure: React.FC<{
  at: number;
  from: number;
  to: number;
  decimals?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  style?: React.CSSProperties;
}> = ({ at, from, to, decimals = 2, duration = 24, prefix = "", suffix = "", style }) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame, [at, at + duration], [from, to], { ...clamp, easing: EASE.figure });
  const shown = frame < at ? 0 : 1;
  return (
    <span style={{ fontVariantNumeric: "tabular-nums", opacity: shown, ...style }}>
      {prefix}
      {v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
};

/** Golpe de sello: entra grande e inclinado y asienta con un rebote corto. */
export const useStamp = (at: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
  return {
    opacity: interpolate(frame, [at, at + 3], [0, 1], clamp),
    transform: `scale(${interpolate(s, [0, 1], [1.9, 1])}) rotate(${interpolate(s, [0, 1], [-9, -3])}deg)`,
  };
};

/** Salida común de escena: el contenido acelera hacia arriba y se va. */
export const useExit = (start: number, duration = 12) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing: EASE.exit });
  return { opacity: 1 - t, transform: `translateY(${-60 * t}px)` };
};

/** Etiqueta pequeña de texto corrido (no monoespaciada ni en mayúsculas). */
export const Label: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({
  children,
  color = C.muted,
  size = 40,
}) => <div style={{ fontFamily: F.text, fontWeight: 500, fontSize: size, color }}>{children}</div>;

/** Borde con perforación (línea discontinua) como la del ticket de la landing. */
export const Perforation: React.FC<{ vertical?: boolean; color?: string; length: number }> = ({
  vertical,
  color = C.surface,
  length,
}) => (
  <svg width={vertical ? 4 : length} height={vertical ? length : 4} style={{ display: "block" }}>
    <line
      x1={vertical ? 2 : 0}
      y1={vertical ? 0 : 2}
      x2={vertical ? 2 : length}
      y2={vertical ? length : 2}
      stroke={color}
      strokeWidth={4}
      strokeDasharray="14 12"
    />
  </svg>
);
