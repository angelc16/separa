"use client";

import { type Lang, useLang } from "@/lib/i18n";

export function LangToggle({ tone = "dark", className = "" }: { tone?: "dark" | "light"; className?: string }) {
  const { lang, setLang } = useLang();
  const base =
    tone === "dark"
      ? "border-wall-muted/40 text-wall-muted [&_[aria-pressed=true]]:bg-wall-ink [&_[aria-pressed=true]]:text-wall"
      : "border-ink/25 text-muted [&_[aria-pressed=true]]:bg-ink [&_[aria-pressed=true]]:text-sand";
  return (
    <div role="group" aria-label="Idioma / Language" className={`inline-flex rounded-full border p-0.5 text-xs font-semibold ${base} ${className}`}>
      {(["es", "en"] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className="min-h-9 min-w-10 rounded-full px-2.5 uppercase transition-colors"
        >
          {l}
        </button>
      ))}
    </div>
  );
}
