"use client";

import {
  Address,
  Asset,
  Horizon,
  Operation,
  TransactionBuilder,
  contract,
  nativeToScVal,
  rpc,
  scValToNative,
} from "@stellar/stellar-sdk";
import { addressKind } from "./address";
import type { ChainPayout } from "./payout";
import { IDS, NET } from "./config";
import { type Dict, es } from "./i18n/es";
import { passkeySubmit } from "./passkey";
import { signWithWallet } from "./wallets";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DynClient = contract.Client & Record<string, (args?: any) => Promise<contract.AssembledTransaction<any>>>;

const readers = new Map<string, Promise<DynClient>>();

export function reader(contractId: string): Promise<DynClient> {
  let c = readers.get(contractId);
  if (!c) {
    c = contract.Client.from({
      contractId,
      rpcUrl: NET.rpcUrl,
      networkPassphrase: NET.passphrase,
    }) as Promise<DynClient>;
    readers.set(contractId, c);
  }
  return c;
}

export async function writer(contractId: string, address: string): Promise<DynClient> {
  return (await contract.Client.from({
    contractId,
    rpcUrl: NET.rpcUrl,
    networkPassphrase: NET.passphrase,
    publicKey: address,
    signTransaction: (xdr: string) => signWithWallet(xdr, address),
  })) as DynClient;
}

export async function read<T>(contractId: string, method: string, args?: object): Promise<T> {
  const c = await reader(contractId);
  return (await c[method](args)).result as T;
}

export async function call<T>(address: string, contractId: string, method: string, args?: object): Promise<T> {
  if (addressKind(address) === "contract") {
    const tx = await (await reader(contractId))[method](args);
    await passkeySubmit(tx);
    return tx.result as T;
  }
  const c = await writer(contractId, address);
  const tx = await c[method](args);
  await tx.sign();
  await sponsorSend(tx.signed!.toXDR());
  return tx.result as T;
}

/** Envía una transacción firmada por la billetera; Separa paga la comisión con un fee-bump. */
async function sponsorSend(xdr: string): Promise<string> {
  const res = await fetch("/api/sponsor", { method: "POST", body: JSON.stringify({ xdr }) });
  const j = (await res.json().catch(() => null)) as { hash?: string; code?: string } | null;
  if (!res.ok || !j?.hash) throw new Error(j?.code ?? "SPONSOR_FAILED");
  return j.hash;
}

export const usdcAsset = () => new Asset("USDC", IDS.usdcIssuer);

export type AccountInfo = { exists: boolean; xlm: number; trustline: boolean; usdc: number };

export async function accountInfo(address: string): Promise<AccountInfo> {
  if (addressKind(address) === "contract") {
    const units = await read<bigint>(IDS.usdc, "balance", { id: address });
    return { exists: true, xlm: 0, trustline: true, usdc: Number(units) / 1e7 };
  }
  const server = new Horizon.Server(NET.horizonUrl);
  try {
    const acc = await server.loadAccount(address);
    const native = acc.balances.find((b) => b.asset_type === "native");
    const usdc = acc.balances.find(
      (b) => "asset_code" in b && b.asset_code === "USDC" && b.asset_issuer === IDS.usdcIssuer,
    );
    return {
      exists: true,
      xlm: Number(native?.balance ?? 0),
      trustline: !!usdc,
      usdc: Number(usdc?.balance ?? 0),
    };
  } catch {
    return { exists: false, xlm: 0, trustline: false, usdc: 0 };
  }
}

export async function fundWithFriendbot(address: string) {
  const r = await fetch(`https://friendbot.stellar.org?addr=${address}`);
  if (!r.ok && r.status !== 400) throw new Error("Friendbot no respondió");
}

/** Activa la cuenta en testnet si hace falta y habilita el USDC de prueba; la comisión la paga Separa. */
export async function addUsdcTrustline(address: string) {
  const server = new Horizon.Server(NET.horizonUrl);
  const acc = await server.loadAccount(address).catch(async () => {
    await fundWithFriendbot(address);
    return server.loadAccount(address);
  });
  const tx = new TransactionBuilder(acc, { fee: "1000", networkPassphrase: NET.passphrase })
    .addOperation(Operation.changeTrust({ asset: usdcAsset() }))
    .setTimeout(120)
    .build();
  const signed = await signWithWallet(tx.toXDR(), address);
  await sponsorSend(signed.signedTxXdr);
}

export async function ledgerTime(): Promise<number> {
  const server = new rpc.Server(NET.rpcUrl);
  const latest = await server.getLatestLedger();
  const l = await server.getLedgers({ startLedger: latest.sequence, pagination: { limit: 1 } });
  return Number(l.ledgers[0]?.ledgerCloseTime ?? Math.floor(Date.now() / 1000));
}

export type Settlement = { period: number; price: bigint; payout: bigint; at: string; tx: string };

export type PactEventName = "offer_created" | "pact_matched" | "period_settled" | "pact_finished";
export type PactEvent = { name: PactEventName; value: Record<string, unknown>; at: string; tx: string };

const LEDGER_SECS = 5;

/**
 * Eventos del contrato para un acuerdo, desde `sinceTs`. Devuelve null si ya salieron de la ventana
 * de retención del RPC (en testnet, unos 7 días).
 */
export async function pactEvents(id: bigint, sinceTs: number, names: PactEventName[]): Promise<PactEvent[] | null> {
  const server = new rpc.Server(NET.rpcUrl);
  const latest = await server.getLatestLedger();
  const nowTs = Math.floor(Date.now() / 1000);
  let start = latest.sequence - Math.ceil((nowTs - sinceTs) / LEDGER_SECS) - 720;
  const idTopic = nativeToScVal(id, { type: "u64" }).toXDR("base64");
  const filters = [
    {
      type: "contract" as const,
      contractIds: [IDS.separa],
      topics: names.map((n) => [nativeToScVal(n, { type: "symbol" }).toXDR("base64"), idTopic]),
    },
  ];
  let res: rpc.Api.GetEventsResponse;
  try {
    res = await server.getEvents({ startLedger: start, filters, limit: 100 });
  } catch (e) {
    const m = String((e as Error).message).match(/range: (\d+) - (\d+)/);
    if (!m) throw e;
    const oldest = Number(m[1]);
    if (start >= oldest) throw e;
    if (oldest - start > 2_000) return null;
    start = oldest + 1;
    res = await server.getEvents({ startLedger: start, filters, limit: 100 });
  }
  const out: PactEvent[] = [];
  for (let page = 0; page < 30; page++) {
    for (const e of res.events) {
      out.push({
        name: scValToNative(e.topic[0]) as PactEventName,
        value: scValToNative(e.value) as Record<string, unknown>,
        at: e.ledgerClosedAt,
        tx: e.txHash,
      });
    }
    const cursorLedger = res.cursor ? Number(BigInt(res.cursor.split("-")[0]) >> 32n) : Infinity;
    if (!res.cursor || cursorLedger >= res.latestLedger - 1) break;
    res = await server.getEvents({ filters, cursor: res.cursor, limit: 100 });
  }
  return out;
}

export async function pactHistory(id: bigint, sinceTs: number): Promise<Settlement[] | null> {
  const events = await pactEvents(id, sinceTs, ["period_settled"]);
  if (!events) return null;
  return events
    .map((e) => ({
      period: Number(e.value.period),
      price: BigInt(e.value.price as bigint),
      payout: BigInt(e.value.payout as bigint),
      at: e.at,
      tx: e.tx,
    }))
    .sort((a, b) => a.period - b.period);
}

const PAYOUT_LOOKBACK_LEDGERS = 3 * 17_280; // ~3 días: el RPC rechaza ventanas mucho más largas

/** Retiros a soles de `from`: transferencias de USDC al socio de pago en los últimos ~3 días. */
export async function payoutEvents(from: string, partner: string): Promise<ChainPayout[]> {
  const server = new rpc.Server(NET.rpcUrl);
  const latest = await server.getLatestLedger();
  const addr = (a: string) => nativeToScVal(Address.fromString(a), { type: "address" }).toXDR("base64");
  const filters = [
    {
      type: "contract" as const,
      contractIds: [IDS.usdc],
      topics: [[nativeToScVal("transfer", { type: "symbol" }).toXDR("base64"), addr(from), addr(partner), "*"]],
    },
  ];
  let start = latest.sequence - PAYOUT_LOOKBACK_LEDGERS;
  let res: rpc.Api.GetEventsResponse;
  try {
    res = await server.getEvents({ startLedger: start, filters, limit: 100 });
  } catch (e) {
    const m = String((e as Error).message).match(/range: (\d+) - (\d+)/);
    if (!m) throw e;
    start = Number(m[1]) + 1;
    res = await server.getEvents({ startLedger: start, filters, limit: 100 });
  }
  const out: ChainPayout[] = [];
  for (let page = 0; page < 20; page++) {
    for (const e of res.events) {
      const v = scValToNative(e.value) as bigint | { amount: bigint };
      out.push({ amount: typeof v === "bigint" ? v : BigInt(v.amount), at: e.ledgerClosedAt, tx: e.txHash });
    }
    const cursorLedger = res.cursor ? Number(BigInt(res.cursor.split("-")[0]) >> 32n) : Infinity;
    if (!res.cursor || cursorLedger >= res.latestLedger - 1) break;
    res = await server.getEvents({ filters, cursor: res.cursor, limit: 100 });
  }
  return out;
}

export function humanError(e: unknown, t: Dict = es): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg === "WRONG_NETWORK") return t.wallet.wrongNetwork;
  if (msg === "ACCESS_DENIED") return t.wallet.denied;
  if (msg === "SIGN_REJECTED") return t.wallet.rejected;
  if (msg === "PASSKEY_CANCELLED") return t.wallet.passkeyCancelled;
  if (msg === "PASSKEY_UNSUPPORTED") return t.wallet.passkeyUnsupported;
  if (msg === "PASSKEY_SESSION_EXPIRED") return t.wallet.passkeyExpired;
  if (t.api[msg]) return t.api[msg];
  const m = msg.match(/Error\(Contract, #(\d+)\)/);
  if (m) return t.tx.errors[Number(m[1])] ?? msg;
  if (/balance|underfunded|insufficient/i.test(msg)) return t.tx.insufficient;
  return msg.split("\n")[0].slice(0, 200);
}
