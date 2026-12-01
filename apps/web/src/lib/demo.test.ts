import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_OFFER, SCRIPT, demoOfferArgs, demoTakeRefusal } from "./demo.ts";
import { type Pact, USDC, collateralForMove } from "./separa.ts";

const offer = (over: Partial<Pact> = {}): Pact => ({
  id: 7n,
  status: { tag: "Open" },
  maker: "GMAKER",
  maker_side: { tag: "BuyUsd" },
  taker: null,
  rate: 37_000_000n,
  notional: 1000n * USDC,
  periods: 5,
  period_secs: 30n,
  collateral: 1250n * USDC,
  maker_collateral: 1250n * USDC,
  taker_collateral: 0n,
  created_at: 1_000n,
  expires_at: 2_000n,
  start: 0n,
  settled: 0,
  ...over,
});

test("demoOfferArgs: oferta de demo a S/ 3.70 (centro del guion), pagos cada 30 s", () => {
  const a = demoOfferArgs("CUSER", "SellUsd");
  assert.equal(a.maker, "CUSER");
  assert.deepEqual(a.side, { tag: "SellUsd", values: undefined });
  assert.equal(a.rate, 37_000_000n);
  assert.equal(a.notional, BigInt(DEMO_OFFER.notional) * USDC);
  assert.equal(a.periods, DEMO_OFFER.periods);
  assert.equal(a.period_secs, 30n);
  const expected = collateralForMove(DEMO_OFFER.notional, DEMO_OFFER.periods, DEMO_OFFER.cover);
  assert.equal(a.collateral, BigInt(expected) * USDC);
});

test("demoOfferArgs: la garantía cabe en el USDC que da el faucet", () => {
  const a = demoOfferArgs("CUSER", "BuyUsd");
  assert.ok(a.collateral <= 5000n * USDC);
});

test("demoOfferArgs: el guion mueve el dólar a ambos lados del precio fijado", () => {
  const fixed = Number(demoOfferArgs("CUSER", "BuyUsd").rate) / 1e7;
  assert.ok(SCRIPT.some((r) => r > fixed));
  assert.ok(SCRIPT.some((r) => r < fixed));
});

test("demoTakeRefusal: acepta una oferta de demo abierta de otra persona", () => {
  assert.equal(demoTakeRefusal(offer(), "GBOT", 1_500), null);
});

test("demoTakeRefusal: rechaza lo que no es una oferta de demo abierta", () => {
  assert.equal(demoTakeRefusal(offer({ status: { tag: "Active" } }), "GBOT", 1_500), "not_open");
  assert.equal(demoTakeRefusal(offer(), "GBOT", 2_000), "expired");
  assert.equal(demoTakeRefusal(offer({ maker: "GBOT" }), "GBOT", 1_500), "own_offer");
  assert.equal(demoTakeRefusal(offer({ period_secs: 2_592_000n }), "GBOT", 1_500), "not_demo_period");
});

test("demoTakeRefusal: no regala garantía para montos grandes", () => {
  assert.equal(demoTakeRefusal(offer({ notional: 2000n * USDC, periods: 5 }), "GBOT", 1_500), null);
  assert.equal(demoTakeRefusal(offer({ notional: 2100n * USDC, periods: 5 }), "GBOT", 1_500), "too_big");
});
