"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Fingerprint } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { IDS } from "@/lib/config";
import { useNow } from "@/lib/hooks";
import { apiMessage, useT } from "@/lib/i18n";
import { type Pact, rangeForMove, usd, usdShort } from "@/lib/separa";
import { accountInfo, addUsdcTrustline, call, humanError, read } from "@/lib/stellar";
import { otherSide } from "./case";
import { Logo } from "./logo";
import { coverPct, fmtPeriod } from "./pacts";
import { useWallet } from "./providers";
import { Scenarios } from "./scenarios";
import { ShareOffer } from "./share-offer";
import { Button, Card } from "./ui";

type Phase = "idle" | "account" | "usdc" | "take";

export function OfferPage({ idParam }: { idParam: string }) {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const { address, kind, connect } = useWallet();
  const now = useNow();
  const id = /^\d{1,19}$/.test(idParam) ? BigInt(idParam) : null;
  const pact = useQuery({
    queryKey: ["pact", idParam],
    queryFn: () => read<Pact>(IDS.separa, "get_pact", { id }),
    enabled: id !== null,
    retry: false,
  });
  const [phase, setPhase] = useState<Phase>("idle");
  const waitingAccount = useRef(false);
  const p = pact.data;

  const accept = async (addr: string) => {
    if (!p) return;
    try {
      setPhase("usdc");
      const acc = await accountInfo(addr);
      if (kind === "classic" && !acc.trustline) await addUsdcTrustline(addr);
      if (acc.usdc * 1e7 < Number(p.collateral)) {
        const r = await fetch("/api/faucet", { method: "POST", body: JSON.stringify({ address: addr }) });
        if (!r.ok) throw new Error(apiMessage(await r.json().catch(() => null), t));
      }
      setPhase("take");
      await call(addr, IDS.separa, "take_offer", { taker: addr, id: p.id, notional: p.notional });
      toast.success(t.offerPage.ok);
      await qc.invalidateQueries();
      router.push(`/acuerdo/${p.id}`);
    } catch (e) {
      toast.error(humanError(e, t));
      setPhase("idle");
    }
  };

  useEffect(() => {
    if (address && waitingAccount.current) {
      waitingAccount.current = false;
      void accept(address);
    }
    // accept depende de address, que es justo lo que dispara este efecto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  const start = () => {
    if (address) return void accept(address);
    waitingAccount.current = true;
    void connect();
  };

  const open = !!p && p.status.tag === "Open" && (now === 0 || Number(p.expires_at) > now);
  const mine = !!p && !!address && p.maker === address;
  const takerSide = p ? otherSide(p.maker_side.tag) : "BuyUsd";
  const k = p ? Number(p.rate) / 1e7 : 0;
  const range = p ? rangeForMove(k, coverPct(p)) : null;
  const busy = phase !== "idle";

  return (
    <div className="min-h-dvh bg-sand text-ink">
      <header className="bg-wall text-wall-ink">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="shrink-0">
            <Logo tone="dark" />
          </Link>
        </div>
        <div className="mx-auto w-full max-w-2xl px-4 pb-6 pt-1 sm:px-6">
          <p className="text-sm text-wall-muted">{t.offerPage.kicker}</p>
          <h1 className="mt-1 font-title text-4xl uppercase leading-none sm:text-5xl">
            {p ? t.offerPage.title(k.toFixed(2)) : "…"}
          </h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl space-y-5 px-4 py-8 sm:px-6">
        {pact.isLoading && <p className="text-muted">{t.agreement.loading}</p>}
        {(id === null || pact.isError) && <p className="rounded-xl bg-paper p-4">{t.agreement.notFound}</p>}

        {p && !open && (
          <Card title={t.offerPage.gone}>
            <Link className="underline underline-offset-4" href={`/acuerdo/${p.id}`}>
              {t.offerPage.seeAgreement} →
            </Link>
          </Card>
        )}

        {p && open && (
          <>
            <p className="text-lg">{t.offerPage.lead}</p>
            <p className="text-sm text-muted">{t.side.hint[takerSide]}</p>

            <Card title={t.side.label[takerSide]}>
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <Term k={t.offerPage.perPayment} v={`US$ ${usdShort(p.notional)}`} />
                <Term k={t.offerPage.payments} v={`${p.periods} · ${fmtPeriod(p.period_secs, t)}`} />
                <Term k={t.offerPage.deposit} v={`${usd(p.collateral)} USDC`} />
              </dl>
              {range && (
                <p className="mt-3 text-sm text-muted tabular-nums">
                  {t.offerPage.range} S/ {range.lo.toFixed(2)} – {range.hi.toFixed(2)}
                </p>
              )}
              <div className="mt-4">
                <Scenarios k={k} notional={Number(p.notional) / 1e7} periods={p.periods} side={takerSide} />
              </div>

              {mine ? (
                <div className="mt-5 space-y-3">
                  <p className="text-sm">{t.offerPage.mine}</p>
                  <ShareOffer p={p} />
                </div>
              ) : (
                <>
                  <Button className="mt-5 w-full" loading={busy} disabled={busy} onClick={start}>
                    {!busy && <Fingerprint size={16} />}{" "}
                    {busy ? t.offerPage.steps[phase as Exclude<Phase, "idle">] : address ? t.offerPage.acceptConnected : t.offerPage.accept}
                  </Button>
                  {!address && <p className="mt-2 text-xs text-muted">{t.offerPage.noInstall}</p>}
                </>
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
}

function Term({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{k}</dt>
      <dd className="font-medium tabular-nums">{v}</dd>
    </div>
  );
}

