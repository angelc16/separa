import {
  CONTRACTS,
  MAINNET,
  PEN,
  TESTNET,
  type DynClient,
  adminKeypair,
  client,
  fromOraclePrice,
  ledgerTime,
  log,
} from "./config";
import { type Published, shouldPublish } from "./feeder-policy";
import { repeatEvery, runOnce } from "./loop";

const INTERVAL_S = Number(process.env.FEEDER_INTERVAL_S ?? 60);
const MAX_SOURCE_AGE_S = Number(process.env.FEEDER_MAX_SOURCE_AGE_S ?? 1800);
const HEARTBEAT_S = Number(process.env.FEEDER_HEARTBEAT_S ?? 300);
const OVERRIDE_REFRESH_S = Number(process.env.FEEDER_OVERRIDE_REFRESH_S ?? 600);

type PriceData = { price: bigint; timestamp: bigint };

type Quote = { price: bigint; source: "override" | "reflector"; label: string };

async function readSourcePrice(oracle: DynClient): Promise<Quote | null> {
  const override = (await oracle.get_override({ asset: PEN })).result as bigint | undefined;
  if (override != null) return { price: override, source: "override", label: "override" };

  const reflector = await client(MAINNET.reflectorFx, MAINNET);
  const quote = (await reflector.lastprice({ asset: PEN })).result as PriceData | undefined;
  if (!quote) throw new Error("Reflector mainnet no devolvió precio de PEN");

  const age = Math.floor(Date.now() / 1000) - Number(quote.timestamp);
  if (age > MAX_SOURCE_AGE_S) {
    log("feeder", `precio de mainnet viejo (${age}s); no publico`);
    return null;
  }
  return { price: quote.price, source: "reflector", label: `reflector-mainnet@${quote.timestamp}` };
}

async function readPublishedPrice(oracle: DynClient): Promise<Published | null> {
  const onchain = (await oracle.lastprice({ asset: PEN })).result as PriceData | undefined;
  return onchain ? { price: onchain.price, at: Number(onchain.timestamp) } : null;
}

async function publishPrice() {
  const oracle = await client(CONTRACTS.oracle, TESTNET, adminKeypair());
  const quote = await readSourcePrice(oracle);
  if (!quote) return;

  // Siempre desde la cadena: la web también publica precios (modo demo).
  const onchain = await readPublishedPrice(oracle);
  const now = await ledgerTime(TESTNET);
  const publish = shouldPublish({
    source: quote.source,
    price: quote.price,
    onchain,
    now,
    heartbeatS: HEARTBEAT_S,
    overrideRefreshS: OVERRIDE_REFRESH_S,
  });
  if (!publish && !runOnce) return;

  const timestamp = now - 5;
  await (await oracle.set_price({ asset: PEN, price: quote.price, timestamp: BigInt(timestamp) })).signAndSend();
  log("feeder", `PEN/USD ${fromOraclePrice(quote.price).toFixed(4)} (${quote.label}) @ ${timestamp}`);
}

export const runFeeder = () => repeatEvery("feeder", INTERVAL_S, publishPrice);

if (import.meta.main) await runFeeder();
