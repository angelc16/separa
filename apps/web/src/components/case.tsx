"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import type { SideTag } from "@/lib/separa";
import { clsx } from "./clsx";

const CaseCtx = createContext<{ side: SideTag; setSide: (s: SideTag) => void }>({
  side: "BuyUsd",
  setSide: () => {},
});
export const useCase = () => useContext(CaseCtx);

export function CaseProvider({ children }: { children: React.ReactNode }) {
  const [side, setSide] = useState<SideTag>("BuyUsd");
  return <CaseCtx.Provider value={{ side, setSide }}>{children}</CaseCtx.Provider>;
}

export const otherSide = (s: SideTag): SideTag => (s === "BuyUsd" ? "SellUsd" : "BuyUsd");

export function CaseSwitch() {
  const t = useT();
  const { side, setSide } = useCase();
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h2 id="case-title" className="font-title text-xl leading-tight">{t.caseSwitch.label}</h2>
        <Link href="/#como-funciona" className="-my-3 py-3 text-sm underline underline-offset-4 sm:hidden">
          {t.caseSwitch.how}
        </Link>
      </div>
      <div role="group" aria-labelledby="case-title" className="grid grid-cols-2 gap-2">
        {(["BuyUsd", "SellUsd"] as SideTag[]).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={side === s}
            onClick={() => setSide(s)}
            className={clsx(
              "rounded-2xl px-3 py-3 text-left transition active:scale-[0.99] sm:px-5 sm:py-4",
              side === s ? "bg-ink text-sand" : "bg-paper text-ink hover:bg-surface",
            )}
          >
            <span className="block font-title text-lg leading-tight sm:text-2xl">{t.side.label[s]}</span>
            <span className={clsx("mt-1 hidden text-sm sm:block", side === s ? "text-wall-muted" : "text-muted")}>
              {t.side.hint[s]}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-2 px-1 text-sm text-muted sm:hidden">{t.side.hint[side]}</p>
    </div>
  );
}
