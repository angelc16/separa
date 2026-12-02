import { type Pact, type SideTag, USDC, collateralForMove } from "./separa.ts";

/** Precios del guion del modo presentador: uno por pago de demo. */
export const SCRIPT = [3.6, 3.8, 3.45, 3.95, 3.7];

/**
 * Oferta de la demo de un toque: S/ 3.70 (centro del guion, para ver pagos en ambas direcciones),
 * US$ 1,000 por pago, 5 pagos de 30 s, protegido al 20%.
 */
export const DEMO_OFFER = { rate: 3.7, notional: 1000, periods: 5, periodSecs: 30, cover: 20 } as const;

/** La contraparte de demo solo acepta ofertas con pagos de demo (≤ 1 min) y volumen acotado. */
const DEMO_MAX_PERIOD_SECS = 60n;
const DEMO_MAX_VOLUME = 10_000n * USDC;

export function demoOfferArgs(maker: string, side: SideTag) {
  const { notional, periods, periodSecs, cover } = DEMO_OFFER;
  return {
    maker,
    side: { tag: side, values: undefined },
    rate: BigInt(Math.round(DEMO_OFFER.rate * 1e7)),
    notional: BigInt(notional) * USDC,
    periods,
    period_secs: BigInt(periodSecs),
    collateral: BigInt(collateralForMove(notional, periods, cover)) * USDC,
  };
}

export type DemoTakeRefusal = "not_open" | "expired" | "own_offer" | "not_demo_period" | "too_big";

export function demoTakeRefusal(p: Pact, taker: string, now: number): DemoTakeRefusal | null {
  if (p.status.tag !== "Open") return "not_open";
  if (now >= Number(p.expires_at)) return "expired";
  if (p.maker === taker) return "own_offer";
  if (p.period_secs > DEMO_MAX_PERIOD_SECS) return "not_demo_period";
  if (p.notional * BigInt(p.periods) > DEMO_MAX_VOLUME) return "too_big";
  return null;
}

/**
 * Inicio del acuerdo de demo (pagos de 30 s) de `address` que acaba de empezar, para que "Reproducir"
 * publique cada precio a mitad de su periodo. Sin uno alineable, el guion sigue el reloj (undefined).
 */
export function scriptStartFor(pacts: Pact[], address: string | null | undefined, now: number): number | undefined {
  if (!address) return undefined;
  const p = pacts.find(
    (p) =>
      p.status.tag === "Active" &&
      (p.maker === address || p.taker === address) &&
      p.period_secs === BigInt(DEMO_OFFER.periodSecs) &&
      p.settled === 0,
  );
  return p && now < Number(p.start) + DEMO_OFFER.periodSecs ? Number(p.start) : undefined;
}
