import "server-only";
import { CodedError } from "./api-errors";
import { demoTakeRefusal } from "./demo";
import type { RelayParams } from "./relay";
import { type Pact, nextFixing } from "./separa";
import { rateLimiter } from "./rate-limit";
import { sponsorRefusal } from "./sponsor-policy";
import {
  Asset,
  Horizon,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  type Transaction,
  contract,
  hash,
  rpc,
} from "@stellar/stellar-sdk";

const RPC = process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org";
const HORIZON = process.env.NEXT_PUBLIC_HORIZON_URL ?? "https://horizon-testnet.stellar.org";
const PASS = Networks.TESTNET;

function secret(name: string): Keypair {
  const s = process.env[name];
  if (!s) throw new CodedError("SERVER_MISCONFIGURED", `Missing ${name} on the server`);
  return Keypair.fromSecret(s);
}

export async function sendTestUsdc(to: string, amount: string) {
  const issuer = secret("USDC_ISSUER_SECRET");
  const server = new Horizon.Server(HORIZON);
  const acc = await server.loadAccount(issuer.publicKey());
  const tx = new TransactionBuilder(acc, { fee: "1000", networkPassphrase: PASS })
    .addOperation(
      Operation.payment({ destination: to, asset: new Asset("USDC", issuer.publicKey()), amount }),
    )
    .setTimeout(60)
    .build();
  tx.sign(issuer);
  const res = await server.submitTransaction(tx);
  return res.hash;
}

export async function sendTestUsdcSac(to: string, amount: string) {
  const issuer = secret("USDC_ISSUER_SECRET");
  const usdc = (await contract.Client.from({
    contractId: process.env.NEXT_PUBLIC_USDC_ID!,
    rpcUrl: RPC,
    networkPassphrase: PASS,
    publicKey: issuer.publicKey(),
    ...contract.basicNodeSigner(issuer, PASS),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  })) as any;
  const tx = await usdc.transfer({ from: issuer.publicKey(), to, amount: BigInt(amount) * 10_000_000n });
  const sent = await tx.signAndSend();
  return sent.sendTransactionResponse?.hash as string;
}

export async function relay(params: RelayParams): Promise<{ status: number; body: unknown }> {
  const key = process.env.RELAYER_API_KEY;
  if (!key) throw new CodedError("SERVER_MISCONFIGURED", "Missing RELAYER_API_KEY on the server");
  const base = (process.env.RELAYER_URL ?? "https://channels.openzeppelin.com/testnet").replace(/\/+$/, "");
  // El relayer de testnet a veces falla de forma pasajera. Reintentar es seguro: la autorización de
  // Soroban lleva nonce, así que la misma transacción no puede ejecutarse dos veces.
  let last: { status: number; body: unknown } = { status: 502, body: null };
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise((ok) => setTimeout(ok, 1_000 * attempt));
    try {
      const res = await fetch(`${base}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ params }),
      });
      last = { status: res.status, body: await res.json().catch(() => null) };
      if (res.status < 500 && last.body !== null) return last;
    } catch {
      last = { status: 502, body: null };
    }
  }
  return last;
}

export async function setDemoPrice(penPerUsd: number | null) {
  const admin = secret("SEPARA_ADMIN_SECRET");
  const oracle = (await contract.Client.from({
    contractId: process.env.NEXT_PUBLIC_ORACLE_ID!,
    rpcUrl: RPC,
    networkPassphrase: PASS,
    publicKey: admin.publicKey(),
    ...contract.basicNodeSigner(admin, PASS),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  })) as any;
  const asset = { tag: "Other", values: ["PEN"] };
  const price = penPerUsd === null ? undefined : BigInt(Math.round(1e14 / penPerUsd));
  await (await oracle.set_override({ asset, price })).signAndSend();
  if (price !== undefined) {
    const server = new rpc.Server(RPC);
    const latest = await server.getLatestLedger();
    const l = await server.getLedgers({ startLedger: latest.sequence, pagination: { limit: 1 } });
    const ts = BigInt(Number(l.ledgers[0].ledgerCloseTime) - 5);
    await (await oracle.set_price({ asset, price, timestamp: ts })).signAndSend();
  }
}

/** Contraparte de demo: cuenta derivada de la llave admin, sin otra variable de entorno. */
function demoTakerKeypair(): Keypair {
  const admin = secret("SEPARA_ADMIN_SECRET");
  return Keypair.fromRawEd25519Seed(hash(Buffer.from(`separa-demo-taker:${admin.secret()}`)));
}

export const demoTakerAddress = () => demoTakerKeypair().publicKey();

/** Crea una cuenta de Separa en testnet si falta (XLM + trustline de USDC) y devuelve su saldo de USDC. */
async function ensureClassicAccount(kp: Keypair): Promise<bigint> {
  const server = new Horizon.Server(HORIZON);
  const issuer = secret("USDC_ISSUER_SECRET").publicKey();
  let acc = await server.loadAccount(kp.publicKey()).catch(() => null);
  if (!acc) {
    const r = await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
    if (!r.ok && r.status !== 400) throw new Error(`friendbot ${r.status}`);
    acc = await server.loadAccount(kp.publicKey());
  }
  const line = acc.balances.find((b) => "asset_code" in b && b.asset_code === "USDC" && b.asset_issuer === issuer);
  if (!line) {
    const tx = new TransactionBuilder(acc, { fee: "1000", networkPassphrase: PASS })
      .addOperation(Operation.changeTrust({ asset: new Asset("USDC", issuer) }))
      .setTimeout(60)
      .build();
    tx.sign(kp);
    await server.submitTransaction(tx);
  }
  return BigInt(Math.round(Number(line?.balance ?? 0) * 1e7));
}

async function separaAs(kp: Keypair) {
  return (await contract.Client.from({
    contractId: process.env.NEXT_PUBLIC_SEPARA_ID!,
    rpcUrl: RPC,
    networkPassphrase: PASS,
    publicKey: kp.publicKey(),
    ...contract.basicNodeSigner(kp, PASS),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  })) as any;
}

export async function demoTake(id: bigint): Promise<string> {
  const bot = demoTakerKeypair();
  const balance = await ensureClassicAccount(bot);
  const separa = await separaAs(bot);
  const pact = (await separa.get_pact({ id })).result as Pact;
  const refusal = demoTakeRefusal(pact, bot.publicKey(), Math.floor(Date.now() / 1000));
  if (refusal) throw new CodedError("DEMO_NOT_TAKEABLE", refusal);
  if (balance < pact.collateral) await sendTestUsdc(bot.publicKey(), "5000");
  const tx = await separa.take_offer({ taker: bot.publicKey(), id, notional: pact.notional });
  const sent = await tx.signAndSend();
  return sent.sendTransactionResponse?.hash as string;
}

/** Respaldo del keeper para la demo: ejecuta los pagos vencidos de un acuerdo de demo (settle es abierto a cualquiera). */
export async function demoSettle(id: bigint): Promise<string | null> {
  const bot = demoTakerKeypair();
  await ensureClassicAccount(bot);
  const separa = await separaAs(bot);
  const pact = (await separa.get_pact({ id })).result as Pact;
  if (pact.status.tag !== "Active" || pact.period_secs > 60n) throw new CodedError("DEMO_NOT_TAKEABLE", "not_demo_pact");
  if (Number(nextFixing(pact)) > Math.floor(Date.now() / 1000)) return null;
  const sent = await (await separa.settle({ id })).signAndSend();
  return sent.sendTransactionResponse?.hash as string;
}

/** Cuenta que paga las comisiones de las billeteras externas (fee-bump), derivada de la llave admin. */
function sponsorKeypair(): Keypair {
  const admin = secret("SEPARA_ADMIN_SECRET");
  return Keypair.fromRawEd25519Seed(hash(Buffer.from(`separa-fee-sponsor:${admin.secret()}`)));
}

const MAX_SPONSORED_FEE = 5_000_000; // 0.5 XLM por transacción: holgado para un llamado a separa, acota el abuso

async function ensureSponsor(kp: Keypair) {
  const exists = await new Horizon.Server(HORIZON).loadAccount(kp.publicKey()).then(() => true, () => false);
  if (exists) return;
  const r = await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
  if (!r.ok && r.status !== 400) throw new Error(`friendbot ${r.status}`);
}

const allowSource = rateLimiter(20, 60_000);

/** Envuelve la transacción firmada por la billetera en un fee-bump que paga Separa y la envía. */
export async function sponsorSubmit(xdr: string): Promise<string> {
  let inner: Transaction;
  try {
    const parsed = TransactionBuilder.fromXDR(xdr, PASS);
    if (!("operations" in parsed) || "innerTransaction" in parsed) throw new Error("fee bump");
    inner = parsed as Transaction;
  } catch {
    throw new CodedError("INVALID_BODY", "not a transaction");
  }
  const refusal = sponsorRefusal(inner, {
    separaId: process.env.NEXT_PUBLIC_SEPARA_ID!,
    usdcIssuer: process.env.NEXT_PUBLIC_USDC_ISSUER!,
    passphrase: PASS,
    maxFee: MAX_SPONSORED_FEE,
    usdcSac: process.env.NEXT_PUBLIC_USDC_ID!,
    payoutPartner: payoutPartnerKeypair().publicKey(),
  });
  if (refusal) throw new CodedError("SPONSOR_REFUSED", refusal);
  if (!allowSource(inner.source)) throw new CodedError("RATE_LIMITED", inner.source);

  const server = new rpc.Server(RPC);
  if (inner.operations[0].type === "invokeHostFunction") {
    // Solo se paga lo que de verdad va a pasar: si la simulación falla, la comisión no se gasta.
    const sim = await server.simulateTransaction(inner);
    if (rpc.Api.isSimulationError(sim)) throw new CodedError("SPONSOR_FAILED", sim.error.split("\n")[0].slice(0, 200));
  }

  const sponsor = sponsorKeypair();
  await ensureSponsor(sponsor);
  const bump = TransactionBuilder.buildFeeBumpTransaction(sponsor, "1000", inner, PASS);
  bump.sign(sponsor);

  const sent = await server.sendTransaction(bump);
  if (sent.status === "ERROR") throw new CodedError("SPONSOR_FAILED", sent.errorResult?.result().switch().name ?? "send error");
  for (let i = 0; i < 30; i++) {
    const r = await server.getTransaction(sent.hash);
    if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return sent.hash;
    if (r.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new CodedError("SPONSOR_FAILED", r.resultXdr.result().switch().name);
    }
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  throw new CodedError("SPONSOR_FAILED", `timeout ${sent.hash}`);
}

/** Socio de pago simulado para el cobro en Yape/Plin: recibe el USDC en testnet; el depósito en soles no ocurre. */
function payoutPartnerKeypair(): Keypair {
  const admin = secret("SEPARA_ADMIN_SECRET");
  return Keypair.fromRawEd25519Seed(hash(Buffer.from(`separa-payout-partner:${admin.secret()}`)));
}

/** Dirección del socio de pago, con su cuenta y trustline listas para recibir USDC. */
export async function payoutPartnerAddress(): Promise<string> {
  const kp = payoutPartnerKeypair();
  await ensureClassicAccount(kp);
  return kp.publicKey();
}
