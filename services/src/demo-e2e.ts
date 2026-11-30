import { Keypair } from "@stellar/stellar-sdk";
import { CONTRACTS, PEN, TESTNET, USDC_UNIT, adminKeypair, client, ledgerTime, log, toOraclePrice } from "./config";
import { ensureFunded } from "./onboarding";

const PERIOD_SECS = 30n;

async function newUser(name: string): Promise<Keypair> {
  const kp = Keypair.random();
  await ensureFunded(kp, 1000);
  log("demo", `${name}: ${kp.publicKey()} con 1000 USDC`);
  return kp;
}

async function forcePrice(penPerUsd: number | null) {
  const oracle = await client(CONTRACTS.oracle, TESTNET, adminKeypair());
  const price = penPerUsd === null ? undefined : toOraclePrice(penPerUsd);
  await (await oracle.set_override({ asset: PEN, price })).signAndSend();
  if (price !== undefined) {
    const timestamp = BigInt((await ledgerTime(TESTNET)) - 5);
    await (await oracle.set_price({ asset: PEN, price, timestamp })).signAndSend();
  }
  log("demo", penPerUsd === null ? "override quitado" : `oráculo forzado a ${penPerUsd}`);
}

async function waitUntil(timestamp: bigint) {
  while (BigInt(await ledgerTime(TESTNET)) < timestamp) await Bun.sleep(5_000);
}

async function usdcBalance(kp: Keypair): Promise<number> {
  const separa = await client(CONTRACTS.separa, TESTNET);
  const token = await client((await separa.token()).result as string, TESTNET);
  return Number((await token.balance({ id: kp.publicKey() })).result as bigint) / Number(USDC_UNIT);
}

const maria = await newUser("María (vende USD)");
const juan = await newUser("Juan (compra USD)");

const asMaria = await client(CONTRACTS.separa, TESTNET, maria);
const offer = await asMaria.create_offer({
  maker: maria.publicKey(),
  side: { tag: "SellUsd", values: undefined },
  rate: 37_000_000n,
  notional: 1_000n * USDC_UNIT,
  periods: 2,
  period_secs: PERIOD_SECS,
  collateral: 150n * USDC_UNIT,
});
const id = (await offer.signAndSend()).result as bigint;
log("demo", `oferta #${id} creada`);

const asJuan = await client(CONTRACTS.separa, TESTNET, juan);
await (await asJuan.take_offer({ taker: juan.publicKey(), id, notional: 1_000n * USDC_UNIT })).signAndSend();
const { start } = (await asJuan.get_pact({ id })).result as { start: bigint };
log("demo", `pacto #${id} activo, inicio ${start}`);

async function settle() {
  const separa = await client(CONTRACTS.separa, TESTNET, adminKeypair());
  const r = await (await separa.settle({ id })).signAndSend();
  log("demo", `settle → ${r.result} periodo(s). María ${await usdcBalance(maria)} · Juan ${await usdcBalance(juan)}`);
}

for (const [n, rate] of [3.6, 4.0].entries()) {
  await forcePrice(rate);
  await waitUntil(start + BigInt(n + 1) * PERIOD_SECS);
  await settle();
}

await forcePrice(null);
const final = (await asJuan.get_pact({ id })).result as { status: { tag: string } };
log("demo", `estado final: ${final.status.tag}. Esperado: María 952.78 · Juan 1047.22`);
