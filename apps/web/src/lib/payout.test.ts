import assert from "node:assert/strict";
import { test } from "node:test";
import { maskPhone, mergePayouts, payoutQuote, validPhone } from "./payout.ts";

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

test("mergePayouts: junta cada retiro de la red con su detalle local (mismo monto, ±15 min)", () => {
  const chain = [
    { amount: 1_000_000_000n, at: "2026-12-03T20:00:00Z", tx: "a" },
    { amount: 20_000_000n, at: "2026-12-04T01:57:02Z", tx: "b" },
  ];
  const local = [{ at: Date.parse("2026-12-04T01:56:40Z"), amount: "20000000", pen: 6.88, app: "Yape", phone: "9•• ••• 321" }];
  assert.deepEqual(mergePayouts(chain, local), [
    { at: "2026-12-04T01:57:02Z", usdc: 2, tx: "b", pen: 6.88, app: "Yape", phone: "9•• ••• 321" },
    { at: "2026-12-03T20:00:00Z", usdc: 100, tx: "a" },
  ]);
});

test("mergePayouts: un detalle local no se usa dos veces ni fuera de la ventana", () => {
  const chain = [
    { amount: 20_000_000n, at: "2026-12-04T02:00:00Z", tx: "x" },
    { amount: 20_000_000n, at: "2026-12-04T03:00:00Z", tx: "y" },
  ];
  const local = [{ at: Date.parse("2026-12-04T02:01:00Z"), amount: "20000000", pen: 6.88, app: "Plin", phone: "9•• ••• 111" }];
  const rows = mergePayouts(chain, local);
  assert.equal(rows.filter((r) => r.app).length, 1);
  assert.equal(rows.find((r) => r.tx === "x")?.app, "Plin");
});
