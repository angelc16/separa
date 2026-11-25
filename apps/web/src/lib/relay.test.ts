import assert from "node:assert/strict";
import { test } from "node:test";
import { relayParams } from "./relay.ts";

test("relayParams acepta una invocación { func, auth }", () => {
  assert.deepEqual(relayParams({ func: "AAAA", auth: ["BBBB", "CCCC"] }), { func: "AAAA", auth: ["BBBB", "CCCC"] });
  assert.deepEqual(relayParams({ func: "AAAA" }), { func: "AAAA", auth: [] });
});

test("relayParams acepta una transacción firmada { xdr }", () => {
  assert.deepEqual(relayParams({ xdr: "AAAA" }), { xdr: "AAAA" });
});

test("relayParams descarta campos extra (no se reenvían al relayer)", () => {
  assert.deepEqual(relayParams({ func: "AAAA", auth: [], apiKey: "x", params: {} }), { func: "AAAA", auth: [] });
});

test("relayParams rechaza cuerpos inválidos", () => {
  for (const bad of [
    null,
    "AAAA",
    [],
    {},
    { func: "AAAA", xdr: "BBBB" },
    { func: "" },
    { func: 1 },
    { func: "AAAA", auth: "BBBB" },
    { func: "AAAA", auth: [1] },
    { xdr: "" },
    { func: "no es base64 !!" },
    { xdr: "A".repeat(200_001) },
    { func: "AAAA", auth: Array(21).fill("AAAA") },
  ]) {
    assert.equal(relayParams(bad), null, JSON.stringify(bad)?.slice(0, 60));
  }
});
