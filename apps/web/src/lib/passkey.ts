"use client";

import type { contract } from "@stellar/stellar-sdk";
import type { SmartAccountKit } from "smart-account-kit";
import { NET, PASSKEY } from "./config";

let kitPromise: Promise<SmartAccountKit> | null = null;

function getKit(): Promise<SmartAccountKit> {
  kitPromise ??= import("smart-account-kit").then(
    ({ SmartAccountKit: Kit, IndexedDBStorage }) =>
      new Kit({
        rpcUrl: NET.rpcUrl,
        networkPassphrase: NET.passphrase,
        accountWasmHash: PASSKEY.accountWasmHash,
        webauthnVerifierAddress: PASSKEY.webauthnVerifier,
        relayerUrl: PASSKEY.relayerUrl,
        rpName: "Separa",
        storage: new IndexedDBStorage(),
      }),
  );
  return kitPromise;
}

export const passkeysSupported = () => typeof window !== "undefined" && typeof window.PublicKeyCredential === "function";

function cancelled(e: unknown): boolean {
  for (let cur: unknown = e, i = 0; cur && i < 4; i++) {
    const name = (cur as { name?: string }).name;
    if (name === "NotAllowedError" || name === "AbortError") return true;
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}

async function guarded<T>(fn: (kit: SmartAccountKit) => Promise<T>): Promise<T> {
  if (!passkeysSupported()) throw new Error("PASSKEY_UNSUPPORTED");
  try {
    return await fn(await getKit());
  } catch (e) {
    throw cancelled(e) ? new Error("PASSKEY_CANCELLED") : e;
  }
}

export function createPasskeyWallet(userName: string): Promise<string> {
  return guarded(async (kit) => {
    const res = await kit.createWallet("Separa", userName, { autoSubmit: true });
    if (res.submitResult && !res.submitResult.success) throw res.submitResult.error;
    return res.contractId;
  });
}

export function connectPasskey(prompt: boolean): Promise<string | null> {
  return guarded(async (kit) => (await kit.connectWallet(prompt ? { prompt: true } : undefined))?.contractId ?? null);
}

export async function disconnectPasskey() {
  if (kitPromise) await (await kitPromise).disconnect();
}

export function passkeySubmit<T>(tx: contract.AssembledTransaction<T>): Promise<string> {
  return guarded(async (kit) => {
    if (!kit.isConnected && !(await kit.connectWallet())) throw new Error("PASSKEY_SESSION_EXPIRED");
    const res = await kit.signAndSubmit(tx);
    if (!res.success) throw res.error;
    return res.hash;
  });
}
