"use client";

import { useSyncExternalStore } from "react";
import { DEMO_OFFER, SCRIPT } from "./demo";

export { SCRIPT };

// Un cambio de precio por periodo de demo, a mitad del periodo: así cae lejos de la fecha de pago
// (los pagos van en la grilla común de múltiplos de 30 s) y el siguiente pago lo usa sin carreras.
const STEP_MS = DEMO_OFFER.periodSecs * 1000;
const msToNextStep = () => STEP_MS - (Date.now() % STEP_MS) + STEP_MS / 2;

export type ScriptState = { step: number | null; nextAt: number };

let state: ScriptState = { step: null, nextAt: 0 };
let timer: ReturnType<typeof setTimeout> | null = null;
const subs = new Set<() => void>();

const emit = (next: ScriptState) => {
  state = next;
  subs.forEach((f) => f());
};

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function useScript(): ScriptState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** Fija (o quita, con null) el precio de demo del oráculo. Devuelve el cuerpo de error de la API si falla. */
export async function postDemoPrice(rate: number | null): Promise<{ ok: true } | { ok: false; body: unknown }> {
  const res = await fetch("/api/demo-price", { method: "POST", body: JSON.stringify({ rate }) });
  if (res.ok) return { ok: true };
  return { ok: false, body: await res.json().catch(() => null) };
}

export function stopScript() {
  if (timer) clearTimeout(timer);
  timer = null;
  emit({ step: null, nextAt: 0 });
}

async function postWithRetry(rate: number, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const r = await postDemoPrice(rate).catch(() => ({ ok: false as const, body: null }));
    if (r.ok) return true;
  }
  return false;
}

/**
 * Reproduce el guion: un precio por periodo de demo. `onStep` avisa cada cambio (para el toast).
 * Con `start` (inicio del acuerdo en el contrato), el precio i se publica a mitad del periodo que
 * termina en el pago i + 1, así cada pago usa exactamente su precio del guion.
 */
export function playScript(
  onStep: (i: number, rate: number) => void,
  opts: { start?: number; onFail?: (rate: number) => void; resetAfter?: boolean } = {},
) {
  stopScript();
  const at = (i: number) =>
    opts.start !== undefined
      ? Math.max(0, (opts.start + i * DEMO_OFFER.periodSecs + DEMO_OFFER.periodSecs / 2) * 1000 - Date.now())
      : i === 0
        ? 0
        : msToNextStep();
  const run = (i: number) => {
    onStep(i, SCRIPT[i]);
    void postWithRetry(SCRIPT[i]).then((ok) => !ok && opts.onFail?.(SCRIPT[i]));
    if (i + 1 < SCRIPT.length) {
      const wait = at(i + 1);
      emit({ step: i, nextAt: Math.floor((Date.now() + wait) / 1000) });
      timer = setTimeout(() => run(i + 1), wait);
    } else if (opts.resetAfter && opts.start !== undefined) {
      // Después del último pago, el oráculo vuelve al precio real para quien entre luego.
      const lastFixing = opts.start + SCRIPT.length * DEMO_OFFER.periodSecs;
      emit({ step: i, nextAt: 0 });
      timer = setTimeout(() => {
        void postDemoPrice(null);
        stopScript();
      }, Math.max(0, (lastFixing + 10) * 1000 - Date.now()));
    } else {
      timer = null;
      emit({ step: i, nextAt: 0 });
    }
  };
  const first = at(0);
  if (first === 0) run(0);
  else {
    emit({ step: null, nextAt: Math.floor((Date.now() + first) / 1000) });
    timer = setTimeout(() => run(0), first);
  }
}
