import assert from "node:assert/strict";
import { test } from "node:test";
import { MIX, musicVolume, voiceWindows } from "./musica.ts";
import { SCENES } from "./timeline.ts";

const DUR = Object.fromEntries(SCENES.map((s) => [s.id, 2000])) as Record<(typeof SCENES)[number]["id"], number>;

test("voiceWindows ubica la voz de cada escena desde su inicio + el retraso de la voz", () => {
  const w = voiceWindows(DUR);
  assert.equal(w.length, 12);
  assert.deepEqual(w[0], { start: 0.25, end: 2.25 });
  assert.deepEqual(w[1], { start: 17.25, end: 19.25 });
});

test("la música baja bajo la voz y sube en las pausas", () => {
  const w = voiceWindows(DUR);
  assert.equal(musicVolume(1, w), MIX.duck);
  assert.equal(musicVolume(10, w), MIX.open);
});

test("los cambios de volumen son graduales, sin saltos", () => {
  const w = [{ start: 10, end: 12 }];
  const before = musicVolume(10 - MIX.ramp / 2, w);
  assert.ok(before < MIX.open && before > MIX.duck);
  const after = musicVolume(12 + MIX.ramp / 2, w);
  assert.ok(after < MIX.open && after > MIX.duck);
});

test("la música entra con un fundido desde silencio", () => {
  assert.equal(musicVolume(0, []), 0);
  assert.equal(musicVolume(MIX.fadeIn, []), MIX.open);
});
