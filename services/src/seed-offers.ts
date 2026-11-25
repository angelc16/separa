import { Keypair, hash } from "@stellar/stellar-sdk";
import { CONTRACTS, RATE_SCALE, TESTNET, USDC_UNIT, adminKeypair, client, ledgerTime, log } from "./config";
import { ensureFunded } from "./onboarding";
import { listPacts } from "./pacts";

type Side = "SellUsd" | "BuyUsd";
type SampleOffer = { side: Side; spread: number; usd: number; periods: number; periodSecs: number; coverPct: number };

const MONTH = 2_592_000;
const WEEK = 604_800;
const MINUTE = 60;

const SAMPLE_OFFERS: SampleOffer[] = [
  { side: "SellUsd", spread: 0.012, usd: 800, periods: 6, periodSecs: MONTH, coverPct: 20 },
  { side: "SellUsd", spread: 0.025, usd: 1500, periods: 3, periodSecs: MONTH, coverPct: 20 },
  { side: "SellUsd", spread: 0.04, usd: 500, periods: 12, periodSecs: WEEK, coverPct: 10 },
  { side: "SellUsd", spread: 0.018, usd: 300, periods: 5, periodSecs: MINUTE, coverPct: 20 },
  { side: "BuyUsd", spread: -0.008, usd: 600, periods: 4, periodSecs: MONTH, coverPct: 30 },
  { side: "BuyUsd", spread: -0.02, usd: 400, periods: 5, periodSecs: MINUTE, coverPct: 20 },
];

function botKeypair(i: number): Keypair {
  return Keypair.fromRawEd25519Seed(hash(Buffer.from(`separa-bot-${i}:${adminKeypair().secret()}`)));
}

function collateralFor(o: SampleOffer): number {
  const move = o.coverPct / 100;
  return Math.ceil(o.usd * o.periods * (1 / (1 - move) - 1) - 1e-6);
}

async function publishOffer(i: number, o: SampleOffer, spot: bigint) {
  const bot = botKeypair(i);
  const separa = await client(CONTRACTS.separa, TESTNET, bot);
  const collateral = collateralFor(o);
  await ensureFunded(bot, collateral + 10);

  const rate = spot + BigInt(Math.round(o.spread * RATE_SCALE));
  const tx = await separa.create_offer({
    maker: bot.publicKey(),
    side: { tag: o.side, values: undefined },
    rate,
    notional: BigInt(o.usd) * USDC_UNIT,
    periods: o.periods,
    period_secs: BigInt(o.periodSecs),
    collateral: BigInt(collateral) * USDC_UNIT,
  });
  const id = (await tx.signAndSend()).result as bigint;
  const verb = o.side === "SellUsd" ? "vende" : "compra";
  log("seed", `bot ${i}: #${id} ${verb} US$ ${o.usd} × ${o.periods} a S/ ${(Number(rate) / RATE_SCALE).toFixed(4)}`);
}

async function cancelOffers(i: number, ids: bigint[]) {
  const bot = botKeypair(i);
  const separa = await client(CONTRACTS.separa, TESTNET, bot);
  for (const id of ids) {
    await (await separa.cancel_offer({ maker: bot.publicKey(), id })).signAndSend();
    log("seed", `bot ${i}: cancelada #${id}`);
  }
}

const cancel = process.argv.includes("--cancel");
const now = await ledgerTime(TESTNET);
const separa = await client(CONTRACTS.separa, TESTNET);
const [spot] = (await separa.spot()).result as [bigint, bigint];
const openOffers = (await listPacts(separa)).filter((p) => p.status.tag === "Open" && Number(p.expires_at) > now);
log("seed", `dólar de hoy: S/ ${(Number(spot) / RATE_SCALE).toFixed(4)}`);

for (const [i, offer] of SAMPLE_OFFERS.entries()) {
  const mine = openOffers.filter((p) => p.maker === botKeypair(i).publicKey());
  if (cancel) await cancelOffers(i, mine.map((p) => p.id));
  else if (mine.length > 0) log("seed", `bot ${i}: ya tiene la oferta #${mine[0].id}`);
  else await publishOffer(i, offer, spot);
}
