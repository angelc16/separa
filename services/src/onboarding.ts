import { Asset, Horizon, Keypair, Operation, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { TESTNET } from "./config";

const horizon = new Horizon.Server(process.env.HORIZON_URL ?? "https://horizon-testnet.stellar.org");

function issuerKeypair(): Keypair {
  return Keypair.fromSecret(process.env.USDC_ISSUER_SECRET!);
}

export function usdcAsset(): Asset {
  return new Asset("USDC", process.env.USDC_ISSUER ?? issuerKeypair().publicKey());
}

async function submit(signer: Keypair, op: xdr.Operation) {
  const account = await horizon.loadAccount(signer.publicKey());
  const tx = new TransactionBuilder(account, { fee: "1000", networkPassphrase: TESTNET.passphrase })
    .addOperation(op)
    .setTimeout(60)
    .build();
  tx.sign(signer);
  return horizon.submitTransaction(tx);
}

export async function friendbot(pub: string) {
  const r = await fetch(`https://friendbot.stellar.org?addr=${pub}`);
  if (!r.ok && r.status !== 400) throw new Error(`friendbot ${r.status}`);
}

export async function hasTrustline(pub: string): Promise<boolean> {
  const { code, issuer } = usdcAsset();
  const account = await horizon.loadAccount(pub);
  return account.balances.some((b) => "asset_code" in b && b.asset_code === code && b.asset_issuer === issuer);
}

export const addTrustline = (kp: Keypair) => submit(kp, Operation.changeTrust({ asset: usdcAsset() }));

export const faucet = (to: string, amount = "1000") =>
  submit(issuerKeypair(), Operation.payment({ destination: to, asset: usdcAsset(), amount }));

export async function ensureFunded(kp: Keypair, usdc: number) {
  await friendbot(kp.publicKey());
  if (!(await hasTrustline(kp.publicKey()))) await addTrustline(kp);
  await faucet(kp.publicKey(), String(usdc));
}
