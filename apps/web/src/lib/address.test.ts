import assert from "node:assert/strict";
import { test } from "node:test";
import { Keypair } from "@stellar/stellar-sdk";
import { addressKind } from "./address.ts";

test("addressKind distingue cuenta clásica (G) de cuenta-contrato (C)", () => {
  assert.equal(addressKind(Keypair.random().publicKey()), "classic");
  assert.equal(addressKind("CBGPG4XLNWHMFLYX4YUYK6HJPFWGGH6PRJE5TPPL5X6XEMAB4N5PCBAT"), "contract");
});

test("addressKind rechaza lo que no es una dirección", () => {
  assert.equal(addressKind(""), null);
  assert.equal(addressKind("GABC"), null);
  assert.equal(addressKind("CBGPG4XLNWHMFLYX4YUYK6HJPFWGGH6PRJE5TPPL5X6XEMAB4N5PCBAA"), null);
  assert.equal(addressKind(Keypair.random().secret()), null);
  assert.equal(addressKind(undefined), null);
  assert.equal(addressKind(42), null);
});
