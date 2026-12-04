import assert from "node:assert/strict";
import { test } from "node:test";
import { COVER_LEVELS, LOT, USDC, collateralForMove, coveredMove, lotOptions, rangeForMove, rate, takeCollateral, usdShort } from "./separa.ts";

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

test("lotOptions: de US$ 100 en 100 hasta el total de la oferta, el total primero", () => {
  assert.deepEqual(lotOptions(300n * USDC), [300n * USDC, 200n * USDC, 100n * USDC]);
  assert.deepEqual(lotOptions(LOT), [LOT]);
  assert.deepEqual(lotOptions(0n), []);
});

test("takeCollateral: proporcional y redondeado hacia abajo, igual que el contrato", () => {
  assert.equal(takeCollateral({ notional: 1000n * USDC, collateral: 150n * USDC }, 300n * USDC), 45n * USDC);
  assert.equal(takeCollateral({ notional: 700n * USDC, collateral: 100n * USDC + 1n }, 100n * USDC), 142_857_143n);
  assert.equal(takeCollateral({ notional: 700n * USDC, collateral: 100n * USDC }, 700n * USDC), 100n * USDC);
});

test("usdShort: sin decimales si el monto es entero, con dos si no", () => {
  assert.equal(usdShort(800n * USDC), "800");
  assert.equal(usdShort(1500n * USDC), "1,500");
  assert.equal(usdShort(45n * USDC + USDC / 2n), "45.50");
});

test("rate: muestra el tipo de cambio con 3 decimales", () => {
  assert.equal(rate(34_934_000n), "3.493");
  assert.equal(rate(39_500_000n), "3.950");
  assert.equal(rate(34_778_400), "3.478");
});
