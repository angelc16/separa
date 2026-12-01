import { Networks } from "@stellar/stellar-sdk";

export const NET = {
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org",
  horizonUrl: process.env.NEXT_PUBLIC_HORIZON_URL ?? "https://horizon-testnet.stellar.org",
  passphrase: Networks.TESTNET,
};

export const IDS = {
  separa: process.env.NEXT_PUBLIC_SEPARA_ID!,
  oracle: process.env.NEXT_PUBLIC_ORACLE_ID!,
  usdc: process.env.NEXT_PUBLIC_USDC_ID!,
  usdcIssuer: process.env.NEXT_PUBLIC_USDC_ISSUER!,
};

export const PASSKEY = {
  accountWasmHash: "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1",
  webauthnVerifier: "CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F",
  relayerUrl: "/api/send",
};

/** Contrato de Reflector (precios FX) en mainnet: de ahí copia el precio el bot de testnet. */
export const REFLECTOR_MAINNET = "CBKGPWGKSKZF52CFHMTRR23TBWTPMRDIYZ4O2P5VS65BMHYH4DXMCJZC";
export const explorerMainnet = (id: string) => `https://stellar.expert/explorer/public/contract/${id}`;

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const PEN = { tag: "Other", values: ["PEN"] } as const;

export const explorer = (kind: "contract" | "account" | "tx", id: string) =>
  `https://stellar.expert/explorer/testnet/${kind}/${id}`;

export const explorerAddress = (address: string) => explorer(address.startsWith("C") ? "contract" : "account", address);
