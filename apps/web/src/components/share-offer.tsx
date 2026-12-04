"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n";
import { shareText } from "@/lib/offer";
import type { Pact } from "@/lib/separa";
import { fmtPeriod } from "./pacts";
import { Button } from "./ui";

/** Comparte el link de una oferta abierta: menú nativo del teléfono o, si no hay, copia el mensaje. */
export function ShareOffer({
  p,
  className,
  variant = "ghost",
  size = "md",
}: {
  p: Pact;
  className?: string;
  variant?: "primary" | "ghost";
  size?: "md" | "sm";
}) {
  const t = useT();
  const share = async () => {
    const url = `${location.origin}/oferta/${p.id}`;
    const text = shareText({
      rate: Number(p.rate) / 1e7,
      notional: Number(p.notional) / 1e7,
      periods: p.periods,
      every: fmtPeriod(p.period_secs, t),
      collateral: Number(p.collateral) / 1e7,
      url,
    });
    if (navigator.share) {
      try {
        await navigator.share({ title: t.share.title, text });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.share.copied);
    } catch {
      toast.message(text);
    }
  };
  return (
    <Button variant={variant} size={size} className={className} onClick={() => void share()}>
      <Share2 size={14} /> {t.share.button}
    </Button>
  );
}
