import assert from "node:assert/strict";
import { test } from "node:test";
import type { CharTiming } from "./lipsync.ts";
import { chunkLine, rechunk, sentenceCaptions, splitSentences } from "./subtitulos.ts";

/** Un carácter cada 100 ms. */
const timed = (text: string): CharTiming[] => [...text].map((c, i) => ({ c, s: i / 10, e: (i + 1) / 10 }));

test("splitSentences: corta en . ! ? seguidos de espacio, no en 3.70", () => {
  assert.deepEqual(splitSentences("Fija su dólar a 3.70 hoy. Esto es Separa."), ["Fija su dólar a 3.70 hoy.", "Esto es Separa."]);
});

test("chunkLine: líneas cortas sin partir palabras", () => {
  const parts = chunkLine("Los dos dejan una garantía en USDC y, en cada fecha, un contrato paga", 30);
  assert.ok(parts.every((p) => p.length <= 30));
  assert.equal(parts.join(" "), "Los dos dejan una garantía en USDC y, en cada fecha, un contrato paga");
});

test("sentenceCaptions: cada oración mostrada usa los tiempos de su oración hablada", () => {
  const say = "Baja a tres cuarenta y cinco. Esto es Separa.";
  const show = "Baja a 3.45. Esto es Separa.";
  const caps = sentenceCaptions(say, show, timed(say), 60);
  assert.deepEqual(
    caps.map((c) => c.text),
    ["Baja a 3.45.", "Esto es Separa."],
  );
  assert.equal(caps[0].startMs, 0);
  assert.equal(caps[0].endMs, 2900);
  assert.equal(caps[1].startMs, 3000);
  assert.equal(caps[1].endMs, 4500);
});

test("sentenceCaptions: oraciones largas se reparten en trozos contiguos", () => {
  const say = "Uno dos tres cuatro cinco seis siete ocho nueve diez.";
  const caps = sentenceCaptions(say, say, timed(say), 20);
  assert.ok(caps.length > 1);
  assert.equal(caps[0].startMs, 0);
  assert.equal(caps[caps.length - 1].endMs, say.length * 100);
  for (let i = 1; i < caps.length; i++) assert.equal(caps[i].startMs, caps[i - 1].endMs);
});

test("sentenceCaptions: exige el mismo número de oraciones", () => {
  assert.throws(() => sentenceCaptions("Uno. Dos.", "Uno.", timed("Uno. Dos."), 40));
});

test("narración: voz y subtítulo de cada escena tienen las mismas oraciones", async () => {
  const { NARRACION } = await import("../data/narracion.ts");
  for (const [id, n] of Object.entries(NARRACION)) {
    assert.equal(splitSentences(n.say).length, splitSentences(n.show).length, id);
  }
});

test("chunkLine: prefiere cortar después de una coma o dos puntos", () => {
  assert.deepEqual(chunkLine("Ana le manda el link a Luis, que ahorra para su cuota inicial.", 48), [
    "Ana le manda el link a Luis,",
    "que ahorra para su cuota inicial.",
  ]);
});

test("rechunk: vuelve a partir subtítulos ya generados sin cambiar los tiempos de cada oración", () => {
  const show = "Ana le manda el link a Luis, que ahorra para su cuota inicial. Nace el pacto.";
  const old = [
    { text: "Ana le manda el link a Luis, que ahorra para su", startMs: 0, endMs: 3000 },
    { text: "cuota inicial.", startMs: 3000, endMs: 4000 },
    { text: "Nace el pacto.", startMs: 4200, endMs: 5000 },
  ];
  const r = rechunk(old, show, 48);
  assert.deepEqual(r.map((s) => s.text), ["Ana le manda el link a Luis,", "que ahorra para su cuota inicial.", "Nace el pacto."]);
  assert.equal(r[0].startMs, 0);
  assert.equal(r[1].endMs, 4000);
  assert.deepEqual(r[2], old[2]);
});

test("chunkLine: trozos parejos, sin palabras sueltas al final", () => {
  const parts = chunkLine("Por dentro: un contrato Soroban con garantías en USDC, el precio de Reflector y cuentas con huella.", 48);
  assert.ok(parts.every((p) => p.length >= 15 && p.length <= 48), JSON.stringify(parts));
});

test("chunkLine: tras cortar en una coma, el resto también queda parejo", () => {
  const parts = chunkLine("Las comisiones las paga Separa, y cada pago usa el último precio antes de su fecha.", 48);
  assert.ok(parts.every((p) => p.length >= 15), JSON.stringify(parts));
});
