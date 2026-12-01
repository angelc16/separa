import { ImageResponse } from "next/og";
import { cachedOfferSummary } from "@/lib/public-read";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Oferta en Separa";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await cachedOfferSummary(id);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "#15171a", color: "#f2f0ea", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, fontWeight: 700 }}>
          <div style={{ width: 22, height: 40, background: "#2747c9" }} />
          <div style={{ width: 22, height: 40, background: "#f2f0ea" }} />
          <div style={{ display: "flex" }}>Separa</div>
        </div>
        {s ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1 }}>{`Fija el dólar a S/ ${s.rate}`}</div>
            <div style={{ fontSize: 40, color: "#c9c6bd" }}>{`US$ ${s.notional} por pago · ${s.periods} pagos · cada ${s.every}`}</div>
            <div style={{ fontSize: 40, color: "#c9c6bd" }}>{`Garantía de cada parte: ${s.collateral} USDC`}</div>
          </div>
        ) : (
          <div style={{ fontSize: 72, fontWeight: 800 }}>Fija tu dólar con otra persona</div>
        )}
        <div style={{ display: "flex", fontSize: 32, color: "#9aa0ff" }}>Acepta con tu huella, sin instalar nada · red de prueba de Stellar</div>
      </div>
    ),
    size,
  );
}
