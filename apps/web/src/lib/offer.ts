import type { SideTag } from "./separa.ts";

export type Scenario = { move: number; price: number; usd: number; pen: number };

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Qué pasa en un pago si el dólar llega a k·(1 + move%). Positivo: recibes; negativo: pagas.
 * Misma fórmula que el contrato: notional × (precio − k) / precio, a favor de quien paga en dólares.
 */
export function scenarios(k: number, notional: number, side: SideTag, moves = [-10, -5, 0, 5, 10]): Scenario[] {
  return moves.map((move) => {
    const price = round2(k * (1 + move / 100));
    const toBuyer = price > 0 ? (notional * (price - k)) / price : 0;
    const usd = round2(side === "BuyUsd" ? toBuyer : -toBuyer);
    return { move, price, usd: usd === 0 ? 0 : usd, pen: round2(usd * price) };
  });
}

const fmt = (n: number) => n.toLocaleString("es-PE", { maximumFractionDigits: 2 });

/** Mensaje para compartir una oferta por WhatsApp u otro chat. */
export function shareText(o: { rate: number; notional: number; periods: number; every: string; collateral: number; url: string }) {
  return (
    `Fijo el dólar a S/ ${o.rate.toFixed(2)}: US$ ${fmt(o.notional)} por pago, ${o.periods} pagos (uno cada ${o.every}). ` +
    `Cada uno deja ${fmt(o.collateral)} USDC de garantía en un contrato de Stellar. ` +
    `Acéptalo con tu huella, sin instalar nada: ${o.url}`
  );
}
