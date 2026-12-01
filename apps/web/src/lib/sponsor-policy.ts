import { Address, Asset, Keypair, StrKey, type Transaction } from "@stellar/stellar-sdk";

/** Qué transacciones de billeteras externas paga Separa con un fee-bump. */
export type SponsorPolicy = { separaId: string; usdcIssuer: string; passphrase: string; maxFee: number };

const SPONSORED_FUNCTIONS = new Set(["create_offer", "take_offer", "settle", "cancel_offer", "expire_offer"]);

export type SponsorRefusal =
  | "network"
  | "source"
  | "signature"
  | "operations"
  | "operation"
  | "contract"
  | "function"
  | "asset"
  | "fee";

/** Firmada por su cuenta de origen: así nadie gasta el cupo de otra cuenta con transacciones ajenas. */
function signedBySource(tx: Transaction): boolean {
  const kp = Keypair.fromPublicKey(tx.source);
  const h = tx.hash();
  return tx.signatures.some((s) => s.hint().equals(kp.signatureHint()) && kp.verify(h, s.signature()));
}

export function sponsorRefusal(tx: Transaction, policy: SponsorPolicy): SponsorRefusal | null {
  if (tx.networkPassphrase !== policy.passphrase) return "network";
  // Solo cuentas G…: una dirección muxed (M…) cambiaría la clave del límite por cuenta.
  if (!StrKey.isValidEd25519PublicKey(tx.source)) return "source";
  if (!signedBySource(tx)) return "signature";
  if (tx.operations.length !== 1) return "operations";
  if (Number(tx.fee) > policy.maxFee) return "fee";
  const op = tx.operations[0];

  if (op.type === "changeTrust") {
    const line = op.line;
    const ok = line instanceof Asset && line.getCode() === "USDC" && line.getIssuer() === policy.usdcIssuer;
    return ok ? null : "asset";
  }

  if (op.type === "invokeHostFunction") {
    if (op.func.switch().name !== "hostFunctionTypeInvokeContract") return "operation";
    const call = op.func.invokeContract();
    if (Address.fromScAddress(call.contractAddress()).toString() !== policy.separaId) return "contract";
    return SPONSORED_FUNCTIONS.has(call.functionName().toString()) ? null : "function";
  }

  return "operation";
}
