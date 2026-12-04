export const USDC = 10_000_000n;
export const RATE_SCALE = 10_000_000n;
export const ORACLE_DECIMALS = 14;

export type SideTag = "BuyUsd" | "SellUsd";
export type StatusTag = "Open" | "Active" | "Cancelled" | "Finished";

export type Pact = {
  id: bigint;
  status: { tag: StatusTag };
  maker: string;
  maker_side: { tag: SideTag };
  taker?: string | null;
  rate: bigint;
  notional: bigint;
  periods: number;
  period_secs: bigint;
  collateral: bigint;
  maker_collateral: bigint;
  taker_collateral: bigint;
  created_at: bigint;
  expires_at: bigint;
  start: bigint;
  settled: number;
};

export type Config = {
  min_collateral_bps: number;
  min_period_secs: bigint;
  max_periods: number;
  max_staleness: bigint;
  twap_records: number;
  offer_ttl_secs: bigint;
};

export const usd = (units: bigint | number) =>
  (Number(units) / 1e7).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Para listas: "1,500" en vez de "1,500.00"; mantiene centavos cuando los hay. */
export const usdShort = (units: bigint | number) => {
  const n = Number(units) / 1e7;
  const whole = Number.isInteger(Math.round(n * 100) / 100);
  return n.toLocaleString("es-PE", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
};

export const rate = (r: bigint | number) => (Number(r) / 1e7).toFixed(3);

export const toUnits = (v: number) => BigInt(Math.round(v * 1e7));

export function periodPayout(notional: bigint, k: bigint, spot: bigint): bigint {
  if (spot === 0n) return 0n;
  return (notional * (spot - k)) / spot;
}

export const COVER_LEVELS = [10, 20, 30] as const;
export type CoverPct = (typeof COVER_LEVELS)[number];

export function collateralForMove(notional: number, periods: number, movePct: number): number {
  const x = movePct / 100;
  if (!(notional > 0) || !(periods > 0) || !(x > 0) || x >= 1) return 0;
  return Math.ceil(notional * periods * (1 / (1 - x) - 1) - 1e-6);
}

export function coveredMove(notional: number, periods: number, collateral: number): number {
  if (!(notional > 0) || !(periods > 0) || !(collateral > 0)) return 0;
  const perPayment = collateral / (notional * periods);
  return (perPayment / (1 + perPayment)) * 100;
}

export const rangeForMove = (k: number, movePct: number) => ({
  lo: k * (1 - movePct / 100),
  hi: k * (1 + movePct / 100),
});

export function mySide(p: Pact, me?: string): SideTag | null {
  if (!me) return null;
  if (p.maker === me) return p.maker_side.tag;
  if (p.taker === me) return p.maker_side.tag === "BuyUsd" ? "SellUsd" : "BuyUsd";
  return null;
}

export function myCollateral(p: Pact, me?: string): bigint {
  if (p.maker === me) return p.maker_collateral;
  if (p.taker === me) return p.taker_collateral;
  return 0n;
}

/** Lote mínimo del contrato (`LOT`): las ofertas se crean y se toman en múltiplos de US$ 100. */
export const LOT = 100n * USDC;
export const LOT_USD = 100;

export function lotOptions(notional: bigint): bigint[] {
  const out: bigint[] = [];
  for (let n = notional - (notional % LOT); n >= LOT; n -= LOT) out.push(n);
  return out;
}

/** Garantía que deposita quien toma `notional` de la oferta (misma división entera que `take_offer`). */
export const takeCollateral = (p: Pick<Pact, "notional" | "collateral">, notional: bigint) =>
  notional === p.notional ? p.collateral : (p.collateral * notional) / p.notional;

export const nextFixing = (p: Pact) => p.start + BigInt(p.settled + 1) * p.period_secs;

export const oracleToRate = (price: bigint) => (price > 0n ? 10n ** 21n / price : 0n);

export const payoutFor = (payout: bigint, side: SideTag) => (side === "BuyUsd" ? payout : -payout);

export const signedUsd = (units: bigint) => `${units > 0n ? "+" : units < 0n ? "−" : ""}${usd(units < 0n ? -units : units)}`;
