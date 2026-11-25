import { StrKey } from "@stellar/stellar-sdk";

export type AddressKind = "classic" | "contract";

export function addressKind(address: unknown): AddressKind | null {
  if (typeof address !== "string") return null;
  if (StrKey.isValidEd25519PublicKey(address)) return "classic";
  if (StrKey.isValidContract(address)) return "contract";
  return null;
}
