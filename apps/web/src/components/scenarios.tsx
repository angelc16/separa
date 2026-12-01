"use client";

import { useT } from "@/lib/i18n";
import { scenarios } from "@/lib/offer";
import type { SideTag } from "@/lib/separa";
import { clsx } from "./clsx";

const fmt = (n: number, locale: string) => Math.abs(n).toLocaleString(locale, { maximumFractionDigits: 0 });

/** "Si el dólar llega a…": cuánto recibe o paga `side` en un pago, para varios precios alrededor de `k`. */
export function Scenarios({ k, notional, periods, side }: { k: number; notional: number; periods: number; side: SideTag }) {
  const t = useT();
  if (!(k > 1) || !(notional > 0)) return null;
  return (
    <div className="rounded-xl bg-sand p-3">
      <p className="text-sm font-semibold">{t.scenarios.title}</p>
      <ul className="mt-2 space-y-1 text-sm tabular-nums">
        {scenarios(k, notional, side).map((s) => (
          <li key={s.move} className="flex justify-between gap-3">
            <span className="text-muted">{t.scenarios.row(s.price.toFixed(2), s.move)}</span>
            <span className={clsx("text-right font-medium", s.usd > 0 ? "text-good" : s.usd < 0 ? "text-loss" : "text-muted")}>
              {s.usd === 0
                ? t.scenarios.none
                : s.usd > 0
                  ? t.scenarios.get(fmt(s.usd, t.locale), fmt(s.pen, t.locale))
                  : t.scenarios.pay(fmt(s.usd, t.locale), fmt(s.pen, t.locale))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">{t.scenarios.note(periods)}</p>
    </div>
  );
}
