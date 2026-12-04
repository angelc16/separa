import assert from "node:assert/strict";
import { test } from "node:test";
import { collateral, sellerPayout, toSoles } from "./fx.ts";

test("sellerPayout: quien vende dólares recibe si el dólar baja y paga si sube", () => {
  // Corrida E2E del 16 nov (doc 05): 3.70 pactado, $1,000.
  assert.equal(sellerPayout(1000, 3.7, 3.6), 27.78);
  assert.equal(sellerPayout(1000, 3.7, 4.0), -75);
  // Guion de la demo
  assert.equal(sellerPayout(1000, 3.7, 3.8), -26.32);
  assert.equal(sellerPayout(1000, 3.7, 3.45), 72.46);
  assert.equal(sellerPayout(1000, 3.7, 3.95), -63.29);
  assert.equal(sellerPayout(1000, 3.7, 3.7), 0);
});

test("toSoles: el pago al precio del día compensa exactamente la diferencia", () => {
  // 1,000 × (3.70/3.45 − 1) × 3.45 = (3.70 − 3.45) × 1,000 = 250
  assert.equal(toSoles(1000 * (3.7 / 3.45 - 1), 3.45), 250);
});

test("collateral: misma fórmula que el formulario de la web (doc 05)", () => {
  assert.equal(collateral(1000, 12, 0.1), 1334);
  assert.equal(collateral(1000, 12, 0.2), 3000);
  assert.equal(collateral(1000, 12, 0.3), 5143);
  assert.equal(collateral(1000, 5, 0.2), 1250);
});
