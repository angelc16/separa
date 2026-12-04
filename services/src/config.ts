import { Keypair, Networks, contract, hash, rpc } from "@stellar/stellar-sdk";

function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Falta la variable de entorno ${name}`);
  return v;
}

export const TESTNET = {
  rpcUrl: env("SEPARA_RPC_URL", "https://soroban-testnet.stellar.org"),
  passphrase: Networks.TESTNET,
};

export const MAINNET = {
  rpcUrl: env("MAINNET_RPC_URL", "https://mainnet.sorobanrpc.com"),
  passphrase: Networks.PUBLIC,
  reflectorFx: env("REFLECTOR_FX_MAINNET", "CBKGPWGKSKZF52CFHMTRR23TBWTPMRDIYZ4O2P5VS65BMHYH4DXMCJZC"),
};

export const CONTRACTS = {
  separa: env("SEPARA_CONTRACT_ID"),
  oracle: env("ORACLE_CONTRACT_ID"),
};

export const PEN = { tag: "Other", values: ["PEN"] } as const;

export const USDC_UNIT = 10_000_000n;
export const RATE_SCALE = 10_000_000;

export const toOraclePrice = (penPerUsd: number) => BigInt(Math.round(1e14 / penPerUsd));
export const fromOraclePrice = (price: bigint) => 1e14 / Number(price);

export function adminKeypair(): Keypair {
  return Keypair.fromSecret(env("SEPARA_ADMIN_SECRET"));
}

/** Cuenta propia del keeper (derivada del admin): así no choca por número de secuencia con el feeder. */
export function keeperKeypair(): Keypair {
  return Keypair.fromRawEd25519Seed(hash(Buffer.from(`separa-keeper:${adminKeypair().secret()}`)));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DynClient = contract.Client & Record<string, (args?: any) => Promise<contract.AssembledTransaction<any>>>;

export async function client(
  contractId: string,
  net: { rpcUrl: string; passphrase: string },
  kp?: Keypair,
): Promise<DynClient> {
  return (await contract.Client.from({
    contractId,
    rpcUrl: net.rpcUrl,
    networkPassphrase: net.passphrase,
    ...(kp
      ? {
          publicKey: kp.publicKey(),
          ...contract.basicNodeSigner(kp, net.passphrase),
        }
      : {}),
  })) as DynClient;
}

/** Hora del último ledger en una sola llamada: pedir luego ese ledger puede caer en un nodo del RPC que aún no lo tiene. */
export async function ledgerTime(net: { rpcUrl: string }): Promise<number> {
  const latest = await new rpc.Server(net.rpcUrl).getLatestLedger();
  return Number(latest.closeTime);
}

export const log = (scope: string, ...args: unknown[]) =>
  console.log(new Date().toISOString(), `[${scope}]`, ...args);
