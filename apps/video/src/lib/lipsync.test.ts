import assert from "node:assert/strict";
import { test } from "node:test";
import { type CharTiming, mouthAt, mouthForChar, toCaptions } from "./lipsync.ts";

const chars = (text: string, step = 0.1): CharTiming[] =>
  [...text].map((c, i) => ({ c, s: i * step, e: (i + 1) * step }));

test("toCaptions arma palabras con espacio inicial desde la segunda", () => {
  const caps = toCaptions(chars("¡Hola mundo!"));
  assert.deepEqual(
    caps.map((c) => c.text),
    ["¡Hola", " mundo!"],
  );
  assert.equal(caps[0].startMs, 0);
  assert.equal(caps[0].endMs, 500);
  assert.equal(caps[1].startMs, 600);
  assert.equal(caps[1].endMs, 1200);
  assert.equal(caps[1].timestampMs, 900);
  assert.equal(caps[1].confidence, null);
});

test("toCaptions ignora espacios repetidos", () => {
  assert.deepEqual(
    toCaptions(chars("a  b")).map((c) => c.text),
    ["a", " b"],
  );
});

test("mouthForChar agrupa vocales, bilabiales y acentos", () => {
  assert.equal(mouthForChar("a"), "open");
  assert.equal(mouthForChar("Á"), "open");
  assert.equal(mouthForChar("é"), "wide");
  assert.equal(mouthForChar("i"), "wide");
  assert.equal(mouthForChar("o"), "round");
  assert.equal(mouthForChar("ú"), "round");
  assert.equal(mouthForChar("m"), "closed");
  assert.equal(mouthForChar("p"), "closed");
  assert.equal(mouthForChar("s"), "small");
  assert.equal(mouthForChar("ñ"), "small");
  assert.equal(mouthForChar("¡"), "closed");
});

test("mouthAt devuelve la boca del carácter que suena, o cerrada fuera del audio", () => {
  const c = chars("ma");
  assert.equal(mouthAt(c, 0.05), "closed");
  assert.equal(mouthAt(c, 0.15), "open");
  assert.equal(mouthAt(c, 5), "closed");
  assert.equal(mouthAt(c, -1), "closed");
});
