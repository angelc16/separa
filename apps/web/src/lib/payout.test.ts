import assert from "node:assert/strict";
import { test } from "node:test";
import { maskPhone, payoutQuote, validPhone } from "./payout.ts";

test("payoutQuote: soles al precio de hoy menos 1% de comisión", () => {
  assert.deepEqual(payoutQuote(100, 3.7), { pen: 366.3, fee: 3.7, rate: 3.7 });
  assert.deepEqual(payoutQuote(0, 3.7), { pen: 0, fee: 0, rate: 3.7 });
});

test("validPhone: celular peruano de 9 dígitos que empieza en 9", () => {
  assert.equal(validPhone("987654321"), true);
  assert.equal(validPhone("987 654 321"), true);
  assert.equal(validPhone("887654321"), false);
  assert.equal(validPhone("98765432"), false);
  assert.equal(validPhone("98765432a"), false);
});

test("maskPhone: muestra solo los últimos 3 dígitos", () => {
  assert.equal(maskPhone("987654321"), "9•• ••• 321");
});
