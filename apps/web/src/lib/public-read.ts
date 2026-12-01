import "server-only";
import { Networks, contract } from "@stellar/stellar-sdk";
import { cacheLife } from "next/cache";
import type { Pact } from "./separa";

const RPC = process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org";

/** Lee una oferta o acuerdo del contrato desde el servidor, sin ninguna llave (solo simulación). */
export async function readPact(id: string): Promise<Pact | null> {
  if (!/^\d{1,19}$/.test(id)) return null;
  try {
    const c = (await contract.Client.from({
      contractId: process.env.NEXT_PUBLIC_SEPARA_ID!,
      rpcUrl: RPC,
      networkPassphrase: Networks.TESTNET,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    })) as any;
    return (await c.get_pact({ id: BigInt(id) })).result as Pact;
  } catch {
    return null;
  }
}

/** Resumen de una oferta en texto plano, para la vista previa al compartir el link. */
export function offerSummary(p: Pact) {
  const rate = (Number(p.rate) / 1e7).toFixed(2);
  const usd = (u: bigint) => (Number(u) / 1e7).toLocaleString("es-PE", { maximumFractionDigits: 2 });
  const secs = Number(p.period_secs);
  const every = secs < 60 ? `${secs} s` : secs < 3600 ? `${Math.round(secs / 60)} min` : secs < 86_400 ? `${Math.round(secs / 3600)} h` : `${Math.round(secs / 86_400)} días`;
  return {
    rate,
    title: `Fija el dólar a S/ ${rate} · US$ ${usd(p.notional)} por pago`,
    description: `${p.periods} pagos, uno cada ${every}. Cada parte deja ${usd(p.collateral)} USDC de garantía en un contrato de Stellar. Acepta con tu huella, sin instalar nada.`,
    notional: usd(p.notional),
    collateral: usd(p.collateral),
    periods: p.periods,
    every,
  };
}

export type OfferSummary = ReturnType<typeof offerSummary>;

/**
 * Resumen cacheado unos minutos, para metadatos e imagen de vista previa. Tasa, monto, pagos y
 * garantía no cambian mientras la oferta existe (salvo que alguien tome una parte).
 */
export async function cachedOfferSummary(id: string): Promise<OfferSummary | null> {
  "use cache";
  cacheLife("minutes");
  const p = await readPact(id);
  return p ? offerSummary(p) : null;
}
