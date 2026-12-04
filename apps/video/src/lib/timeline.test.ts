import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { FPS, SCENES, TOTAL_FRAMES, VOICE_DELAY_S, VOICE_TAIL_S, sceneStart } from "./timeline.ts";

test("las escenas suman 2:37 con la voz real (máximo de las bases: 3:00)", () => {
  assert.equal(TOTAL_FRAMES, 157 * FPS);
  assert.ok(TOTAL_FRAMES <= 180 * FPS);
});

test("sceneStart devuelve el frame donde empieza cada escena", () => {
  assert.equal(sceneStart("E1"), 0);
  assert.equal(sceneStart("E2"), 17 * FPS);
  assert.equal(sceneStart("E5"), 46 * FPS);
  assert.equal(sceneStart("E7"), 71 * FPS);
  assert.equal(sceneStart("E8"), 85 * FPS);
  assert.equal(sceneStart("E9"), 105 * FPS);
  assert.equal(sceneStart("E10"), 121 * FPS);
  assert.equal(sceneStart("E11"), 135 * FPS);
  assert.equal(sceneStart("E12"), 149 * FPS);
});

test("ids únicos y en orden E1…E12", () => {
  assert.deepEqual(
    SCENES.map((s) => s.id),
    ["E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8", "E9", "E10", "E11", "E12"],
  );
});

test("la voz de cada escena cabe en su duración", () => {
  const voz = JSON.parse(readFileSync(new URL("../data/voz-escenas.json", import.meta.url), "utf8")) as Record<
    string,
    { durationMs: number }
  >;
  for (const s of SCENES) {
    assert.ok(voz[s.id], `falta la voz de ${s.id}`);
    assert.ok(VOICE_DELAY_S + voz[s.id].durationMs / 1000 + VOICE_TAIL_S <= s.seconds, `${s.id} no cabe en ${s.seconds} s`);
  }
});
