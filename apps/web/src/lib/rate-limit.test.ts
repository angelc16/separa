import assert from "node:assert/strict";
import { test } from "node:test";
import { rateLimiter } from "./rate-limit.ts";

test("rateLimiter: deja pasar hasta el límite por clave dentro de la ventana", () => {
  const allow = rateLimiter(3, 60_000);
  assert.deepEqual([1, 2, 3, 4].map(() => allow("a", 0)), [true, true, true, false]);
  assert.equal(allow("b", 0), true);
});

test("rateLimiter: la ventana se libera con el tiempo", () => {
  const allow = rateLimiter(2, 60_000);
  allow("a", 0);
  allow("a", 1_000);
  assert.equal(allow("a", 59_999), false);
  assert.equal(allow("a", 60_001), true);
});
