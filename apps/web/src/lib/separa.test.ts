import assert from "node:assert/strict";
import { test } from "node:test";
import { COVER_LEVELS, collateralForMove, coveredMove, rangeForMove } from "./separa.ts";

test("collateralForMove: 12 pagos de $1,000 en los tres niveles", () => {
  assert.equal(collateralForMove(1000, 12, 10), 1334);
  assert.equal(collateralForMove(1000, 12, 20), 3000);
  assert.equal(collateralForMove(1000, 12, 30), 5143);
});

test("collateralForMove: no suma un dólar de más por error de coma flotante", () => {
  assert.equal(collateralForMove(1000, 3, 20), 750);
  assert.equal(collateralForMove(1000, 4, 20), 1000);
  assert.equal(collateralForMove(300, 5, 20), 375);
});

test("collateralForMove: nunca baja del mínimo del contrato (10% de un pago)", () => {
  for (const n of [1, 7, 50, 333, 1000, 25_000]) {
    for (const p of [1, 2, 12, 36]) {
      for (const pct of COVER_LEVELS) {
        assert.ok(collateralForMove(n, p, pct) * 10 >= n, `n=${n} p=${p} pct=${pct}`);
      }
    }
  }
});

test("collateralForMove: alcanza para pagar el peor caso en todos los pagos", () => {
  for (const pct of COVER_LEVELS) {
    const x = pct / 100;
    const worst = 800 * 6 * (1 / (1 - x) - 1);
    assert.ok(collateralForMove(800, 6, pct) >= worst - 1e-6);
  }
});

test("collateralForMove: entradas inválidas dan 0", () => {
  assert.equal(collateralForMove(0, 3, 20), 0);
  assert.equal(collateralForMove(1000, 0, 20), 0);
  assert.equal(collateralForMove(Number.NaN, 3, 20), 0);
});

test("coveredMove es el inverso de collateralForMove", () => {
  for (const pct of COVER_LEVELS) {
    const c = collateralForMove(1000, 12, pct);
    assert.equal(Math.round(coveredMove(1000, 12, c)), pct);
  }
  assert.equal(Math.round(coveredMove(800, 6, 120)), 2);
  assert.equal(coveredMove(0, 6, 120), 0);
});

test("rangeForMove: rango simétrico sobre la tasa pactada", () => {
  const r = rangeForMove(3.7, 20);
  assert.equal(r.lo.toFixed(2), "2.96");
  assert.equal(r.hi.toFixed(2), "4.44");
});
