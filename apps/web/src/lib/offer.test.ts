import assert from "node:assert/strict";
import { test } from "node:test";
import { scenarios, shareText } from "./offer.ts";

test("scenarios: si el dólar sube, quien paga en dólares recibe; si baja, paga", () => {
  const rows = scenarios(3.7, 1000, "BuyUsd", [-10, 0, 10]);
  assert.deepEqual(rows.map((r) => r.price), [3.33, 3.7, 4.07]);
  const [down, flat, up] = rows;
  assert.ok(down.usd < 0, "baja: paga");
  assert.equal(flat.usd, 0);
  assert.ok(up.usd > 0, "sube: recibe");
  // US$ 1,000 × (4.07 − 3.70) / 4.07 = 90.91
  assert.equal(up.usd, 90.91);
  assert.equal(up.pen, Math.round(90.91 * 4.07 * 100) / 100);
});

test("scenarios: para quien cobra en dólares es al revés", () => {
  const [down, , up] = scenarios(3.7, 1000, "SellUsd", [-10, 0, 10]);
  assert.ok(down.usd > 0);
  assert.ok(up.usd < 0);
});

test("shareText: el mensaje lleva tasa, monto, pagos, garantía y el link", () => {
  const txt = shareText({ rate: 3.7, notional: 1000, periods: 5, every: "30 s", collateral: 1250, url: "https://x/oferta/9" });
  for (const part of ["S/ 3.70", "US$ 1,000", "5 pagos", "30 s", "1,250 USDC", "https://x/oferta/9"]) {
    assert.ok(txt.includes(part), part);
  }
});
