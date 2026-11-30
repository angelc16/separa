import { expect, test } from "bun:test";
import { shouldPublish } from "./feeder-policy";

const base = { heartbeatS: 300, overrideRefreshS: 600 };

test("precio real: publica si cambió o si pasó el latido", () => {
  expect(shouldPublish({ ...base, source: "reflector", price: 2n, onchain: { price: 1n, at: 1000 }, now: 1010 })).toBe(true);
  expect(shouldPublish({ ...base, source: "reflector", price: 1n, onchain: { price: 1n, at: 1000 }, now: 1010 })).toBe(false);
  expect(shouldPublish({ ...base, source: "reflector", price: 1n, onchain: { price: 1n, at: 1000 }, now: 1300 })).toBe(true);
  expect(shouldPublish({ ...base, source: "reflector", price: 1n, onchain: null, now: 1000 })).toBe(true);
});

test("override de la demo: no pisa lo que publica la web", () => {
  expect(shouldPublish({ ...base, source: "override", price: 1n, onchain: { price: 2n, at: 1000 }, now: 1020 })).toBe(false);
  expect(shouldPublish({ ...base, source: "override", price: 1n, onchain: { price: 1n, at: 1000 }, now: 1599 })).toBe(false);
});

test("override de la demo: lo refresca antes de que quede viejo", () => {
  expect(shouldPublish({ ...base, source: "override", price: 1n, onchain: { price: 1n, at: 1000 }, now: 1600 })).toBe(true);
  expect(shouldPublish({ ...base, source: "override", price: 1n, onchain: null, now: 1000 })).toBe(true);
});
