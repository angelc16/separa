import { expect, test } from "bun:test";
import { isStuck } from "./keeper-policy";

const noPrice = 'Transaction simulation failed: "HostError: Error(Contract, #13)"';
const base = { fixing: 1000, maxStalenessS: 900 };

test("sin precio en una fecha vencida hace más de max_staleness: queda trabado", () => {
  expect(isStuck({ ...base, message: noPrice, now: 1901 })).toBe(true);
});

test("sin precio en una fecha reciente: se reintenta (el feeder aún puede publicar)", () => {
  expect(isStuck({ ...base, message: noPrice, now: 1010 })).toBe(false);
  expect(isStuck({ ...base, message: noPrice, now: 1900 })).toBe(false);
});

test("otros errores nunca lo dan por trabado", () => {
  expect(isStuck({ ...base, message: "undefined is not an object (evaluating 'scv.type')", now: 99999 })).toBe(false);
  expect(isStuck({ ...base, message: 'HostError: Error(Contract, #12)', now: 99999 })).toBe(false);
  expect(isStuck({ ...base, message: 'HostError: Error(Contract, #130)', now: 99999 })).toBe(false);
});
