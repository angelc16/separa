import assert from "node:assert/strict";
import { test } from "node:test";
import { SCENES } from "./timeline.ts";
import { WHATSAPP_S, tramosPorEscena } from "./tramos.ts";

const marks = {
  ana: { E5: 4, "E5-usdc": 30, E6: 32, "E6-publicada": 70, E7: 72, "E8-reproducir": 150, E9: 330, "E9-cobro": 360 },
  luis: { E7: 3, "E7-pacto": 50, E8: 52, "E8-fin": 220, "E8-explorador": 230 },
};
const durations = { explorer: 9 };

test("cada escena grabada dura lo mismo que en la línea de tiempo (E7 incluye el chat animado)", () => {
  const t = tramosPorEscena(marks, durations, "40");
  for (const id of ["E5", "E6", "E7", "E8", "E9"] as const) {
    const total = t[id].reduce((s, x) => s + x.seconds, 0) + (id === "E7" ? WHATSAPP_S : 0);
    assert.ok(Math.abs(total - SCENES.find((s) => s.id === id)!.seconds) < 1e-9, id);
  }
});

test("los tramos nunca van hacia atrás ni más lento que tiempo real", () => {
  const t = tramosPorEscena(marks, durations, "40");
  for (const list of Object.values(t)) {
    for (const x of list) {
      assert.ok(x.to > x.from, `${x.file} ${x.from}→${x.to}`);
      assert.ok(x.to - x.from >= x.seconds * 0.99, `${x.file} ${x.from}→${x.to} en ${x.seconds} s`);
    }
  }
});

test("E8 muestra a Ana pulsar Reproducir, los pagos en la página de Luis y la transacción", () => {
  const t = tramosPorEscena(marks, durations, "40");
  assert.deepEqual(t.E8.map((x) => x.file), ["ana", "luis", "explorer"]);
  assert.equal(t.E8[1].path, "/acuerdo/40");
});
