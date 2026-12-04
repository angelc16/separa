import type React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F, clamp } from "../theme";
import { Paper } from "../ui";

export type LinkPreview = {
  /** Mensaje que arma el botón Compartir (lib/offer.ts → shareText). */
  message: string;
  /** Imagen OG de /oferta/<n>, guardada en public/ por film.mjs. */
  image: string;
  title: string;
  description: string;
  domain: string;
};

const CHAT = { bg: "#efeae2", out: "#d9fdd3", header: "#f0f2f5", tick: "#53bdeb", meta: "#667781" };

/**
 * E7 (primera parte): Ana manda el link a Luis y el chat muestra la vista previa de la oferta.
 * Se anima en vez de grabar un teléfono: misma imagen, título y texto que genera la página real.
 */
export const WhatsApp: React.FC<{ preview: LinkPreview; durationInFrames: number }> = ({ preview, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneIn = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 18 });
  const bubble = spring({ frame: frame - 14, fps, config: { damping: 14, stiffness: 160 } });
  const read = frame > 46;
  const tap = interpolate(frame, [durationInFrames - 34, durationInFrames - 24], [0, 1], clamp);
  const press = interpolate(frame, [durationInFrames - 30, durationInFrames - 24, durationInFrames - 18], [1, 0.97, 1], clamp);
  const out = interpolate(frame, [durationInFrames - 12, durationInFrames], [0, 1], { ...clamp, easing: EASE.exit });

  return (
    <Paper>
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 28, opacity: 1 - out }}>
        <div
          style={{
            width: 540,
            height: 860,
            borderRadius: 56,
            padding: 14,
            backgroundColor: C.ink,
            boxShadow: "0 40px 80px rgba(21,23,26,0.25)",
            transform: `translateY(${(1 - phoneIn) * 80}px) scale(${1 - out * 0.04})`,
            opacity: phoneIn,
          }}
        >
          <div style={{ width: "100%", height: "100%", borderRadius: 44, overflow: "hidden", backgroundColor: CHAT.bg, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "40px 24px 16px", backgroundColor: CHAT.header }}>
              <div style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.accent, color: C.sand, display: "grid", placeItems: "center", fontFamily: F.display, fontSize: 28 }}>
                L
              </div>
              <div style={{ fontFamily: F.text, fontWeight: 600, fontSize: 28, color: C.ink }}>Luis</div>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 18 }}>
              <div
                style={{
                  alignSelf: "flex-end",
                  width: 450,
                  padding: 8,
                  borderRadius: 14,
                  borderTopRightRadius: 4,
                  backgroundColor: CHAT.out,
                  boxShadow: "0 1px 1px rgba(0,0,0,0.08)",
                  transformOrigin: "100% 100%",
                  transform: `scale(${bubble * press})`,
                  opacity: Math.min(1, bubble * 1.5),
                  fontFamily: F.text,
                }}
              >
                <div style={{ position: "relative", borderRadius: 10, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.05)" }}>
                  <Img src={staticFile(preview.image)} style={{ width: "100%", display: "block" }} />
                  <div style={{ padding: "10px 12px 12px" }}>
                    <div style={{ fontWeight: 600, fontSize: 20, color: C.ink, lineHeight: 1.25 }}>{preview.title}</div>
                    <div style={{ marginTop: 4, fontSize: 17, color: CHAT.meta, lineHeight: 1.3 }}>{preview.description}</div>
                    <div style={{ marginTop: 6, fontSize: 15, color: CHAT.meta }}>{preview.domain}</div>
                  </div>
                  <div style={{ position: "absolute", inset: 0, backgroundColor: C.ink, opacity: tap * 0.12 }} />
                </div>
                <div style={{ padding: "8px 6px 2px", fontSize: 16, color: C.ink, lineHeight: 1.35, overflowWrap: "anywhere" }}>{preview.message}</div>
                <div style={{ textAlign: "right", fontSize: 14, color: CHAT.meta, padding: "0 6px" }}>
                  19:42 <span style={{ color: read ? CHAT.tick : CHAT.meta, fontWeight: 600 }}>✓✓</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Paper>
  );
};
