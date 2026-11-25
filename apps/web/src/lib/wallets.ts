"use client";

import { NET } from "./config";

type Kit = typeof import("@creit-tech/stellar-wallets-kit/sdk").StellarWalletsKit;

let kitPromise: Promise<Kit> | null = null;

function getKit(): Promise<Kit> {
  kitPromise ??= Promise.all([
    import("@creit-tech/stellar-wallets-kit/sdk"),
    import("@creit-tech/stellar-wallets-kit/modules/utils"),
    import("@creit-tech/stellar-wallets-kit/types"),
  ]).then(([{ StellarWalletsKit }, { defaultModules }, { Networks }]) => {
    StellarWalletsKit.init({ modules: defaultModules(), network: Networks.TESTNET });
    return StellarWalletsKit;
  });
  return kitPromise;
}

const message = (e: unknown) => (e as { message?: string } | null)?.message ?? "";

export async function connectWallet(): Promise<string | null> {
  const kit = await getKit();
  let address: string;
  try {
    ({ address } = await kit.authModal());
  } catch (e) {
    if (/closed the modal/i.test(message(e))) return null;
    throw new Error(message(e) || "ACCESS_DENIED");
  }
  const net = await kit.getNetwork().catch(() => null);
  if (net?.networkPassphrase && net.networkPassphrase !== NET.passphrase) {
    await kit.disconnect().catch(() => {});
    throw new Error("WRONG_NETWORK");
  }
  return address;
}

export async function currentWalletAddress(): Promise<string | null> {
  try {
    const kit = await getKit();
    const live = kit.selectedModule.productId === "freighter";
    return (await (live ? kit.fetchAddress() : kit.getAddress())).address || null;
  } catch {
    return null;
  }
}

export async function signWithWallet(xdr: string, address: string) {
  const kit = await getKit();
  try {
    return await kit.signTransaction(xdr, { networkPassphrase: NET.passphrase, address });
  } catch (e) {
    throw new Error(message(e) || "SIGN_REJECTED");
  }
}

export async function disconnectWallet() {
  if (kitPromise) await (await kitPromise).disconnect().catch(() => {});
}
