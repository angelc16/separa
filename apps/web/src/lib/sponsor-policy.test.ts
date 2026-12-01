import assert from "node:assert/strict";
import { test } from "node:test";
import { Account, Asset, Keypair, MuxedAccount, Networks, Operation, StrKey, TransactionBuilder, nativeToScVal } from "@stellar/stellar-sdk";
import { type SponsorPolicy, sponsorRefusal } from "./sponsor-policy.ts";

const user = Keypair.random();
const issuer = Keypair.random().publicKey();
const SEPARA = StrKey.encodeContract(Buffer.alloc(32, 1));
const OTHER = StrKey.encodeContract(Buffer.alloc(32, 2));
const USDC_SAC = StrKey.encodeContract(Buffer.alloc(32, 3));
const PARTNER = Keypair.random().publicKey();
const policy: SponsorPolicy = {
  separaId: SEPARA,
  usdcIssuer: issuer,
  passphrase: Networks.TESTNET,
  maxFee: 20_000_000,
  usdcSac: USDC_SAC,
  payoutPartner: PARTNER,
};

const build = (ops: ReturnType<typeof Operation.changeTrust>[], fee = "1000", passphrase = Networks.TESTNET) => {
  const b = new TransactionBuilder(new Account(user.publicKey(), "1"), { fee, networkPassphrase: passphrase });
  ops.forEach((op) => b.addOperation(op));
  const tx = b.setTimeout(60).build();
  tx.sign(user);
  return tx;
};

const invoke = (contract: string, fn: string) =>
  Operation.invokeContractFunction({ contract, function: fn, args: [nativeToScVal(1n, { type: "u64" })] });

test("patrocina las llamadas permitidas al contrato separa", () => {
  for (const fn of ["create_offer", "take_offer", "settle", "cancel_offer", "expire_offer"]) {
    assert.equal(sponsorRefusal(build([invoke(SEPARA, fn)]), policy), null, fn);
  }
});

test("patrocina activar la trustline del USDC de prueba", () => {
  assert.equal(sponsorRefusal(build([Operation.changeTrust({ asset: new Asset("USDC", issuer) })]), policy), null);
});

test("no patrocina otras funciones, otros contratos ni otros activos", () => {
  assert.equal(sponsorRefusal(build([invoke(SEPARA, "set_config")]), policy), "function");
  assert.equal(sponsorRefusal(build([invoke(SEPARA, "upgrade")]), policy), "function");
  assert.equal(sponsorRefusal(build([invoke(OTHER, "create_offer")]), policy), "contract");
  assert.equal(sponsorRefusal(build([Operation.changeTrust({ asset: new Asset("USDC", Keypair.random().publicKey()) })]), policy), "asset");
});

test("no patrocina pagos, varias operaciones, otra red ni comisiones altas", () => {
  const pay = Operation.payment({ destination: Keypair.random().publicKey(), asset: Asset.native(), amount: "1" });
  assert.equal(sponsorRefusal(build([pay]), policy), "operation");
  assert.equal(sponsorRefusal(build([invoke(SEPARA, "settle"), invoke(SEPARA, "settle")]), policy), "operations");
  assert.equal(sponsorRefusal(build([invoke(SEPARA, "settle")], "1000", Networks.PUBLIC), policy), "network");
  assert.equal(sponsorRefusal(build([invoke(SEPARA, "settle")], "30000000"), policy), "fee");
});

test("solo patrocina transacciones firmadas por su cuenta de origen", () => {
  const unsigned = new TransactionBuilder(new Account(user.publicKey(), "1"), { fee: "1000", networkPassphrase: Networks.TESTNET })
    .addOperation(invoke(SEPARA, "settle"))
    .setTimeout(60)
    .build();
  assert.equal(sponsorRefusal(unsigned, policy), "signature");
  unsigned.sign(Keypair.random());
  assert.equal(sponsorRefusal(unsigned, policy), "signature");
});

test("no patrocina orígenes muxed (M…), que esquivarían el límite por cuenta", () => {
  const muxed = new MuxedAccount(new Account(user.publicKey(), "1"), "7");
  const tx = new TransactionBuilder(muxed, { fee: "1000", networkPassphrase: Networks.TESTNET })
    .addOperation(invoke(SEPARA, "settle"))
    .setTimeout(60)
    .build();
  tx.sign(user);
  assert.equal(sponsorRefusal(tx, policy), "source");
});

const transfer = (to: string, fn = "transfer") =>
  Operation.invokeContractFunction({
    contract: USDC_SAC,
    function: fn,
    args: [
      nativeToScVal(user.publicKey(), { type: "address" }),
      nativeToScVal(to, { type: "address" }),
      nativeToScVal(10n, { type: "i128" }),
    ],
  });

test("patrocina enviar USDC solo al socio de pago (cobro en Yape simulado)", () => {
  assert.equal(sponsorRefusal(build([transfer(PARTNER)]), policy), null);
  assert.equal(sponsorRefusal(build([transfer(Keypair.random().publicKey())]), policy), "destination");
  assert.equal(sponsorRefusal(build([transfer(PARTNER, "approve")]), policy), "function");
});
