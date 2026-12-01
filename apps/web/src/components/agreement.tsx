"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { IDS, explorer, explorerAddress } from "@/lib/config";
import { useT } from "@/lib/i18n";
import { type Pact, oracleToRate, rangeForMove, rate, usd, usdShort } from "@/lib/separa";
import { type PactEvent, pactEvents, read } from "@/lib/stellar";
import { Logo } from "./logo";
import { coverPct, fmtPeriod } from "./pacts";
import { useDemoTaker } from "./quick-demo";
import { Badge, Card, short } from "./ui";

const TONE = { Open: "sky", Active: "emerald", Cancelled: "zinc", Finished: "zinc" } as const;

function usePact(id: bigint | null) {
  return useQuery({
    queryKey: ["pact", String(id)],
    queryFn: () => read<Pact>(IDS.separa, "get_pact", { id }),
    enabled: id !== null,
    retry: false,
  });
}

function useTimeline(p: Pact | undefined) {
  return useQuery({
    queryKey: ["timeline", String(p?.id), p?.status.tag, p?.settled],
    queryFn: () => pactEvents(p!.id, Number(p!.created_at), ["offer_created", "pact_matched", "period_settled", "pact_finished"]),
    enabled: !!p,
    refetchInterval: p?.status.tag === "Active" ? 8_000 : false,
  });
}

export function AgreementPage({ idParam }: { idParam: string }) {
  const t = useT();
  const id = /^\d{1,19}$/.test(idParam) ? BigInt(idParam) : null;
  const pact = usePact(id);
  const p = pact.data;
  const timeline = useTimeline(p);
  const demoTaker = useDemoTaker();

  const party = (addr: string | null | undefined) =>
    !addr ? (
      <span className="text-muted">{t.agreement.waiting}</span>
    ) : (
      <a className="inline-flex items-center gap-1 font-mono text-sm underline underline-offset-4" href={explorerAddress(addr)} target="_blank">
        {addr === demoTaker.data ? t.quick.counterparty : short(addr)} <ExternalLink size={11} />
      </a>
    );

  const buyer = p ? (p.maker_side.tag === "BuyUsd" ? p.maker : p.taker) : null;
  const seller = p ? (p.maker_side.tag === "BuyUsd" ? p.taker : p.maker) : null;
  const range = p ? rangeForMove(Number(p.rate) / 1e7, coverPct(p)) : null;

  return (
    <div className="min-h-dvh bg-sand text-ink">
      <header className="bg-wall text-wall-ink">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="shrink-0">
            <Logo tone="dark" />
          </Link>
          <Link href="/app" className="rounded-full bg-sand px-4 py-2 text-sm font-semibold text-ink hover:bg-surface">
            {t.agreement.tryIt}
          </Link>
        </div>
        <div className="mx-auto w-full max-w-3xl px-4 pb-6 pt-1 sm:px-6">
          <p className="text-sm text-wall-muted">{t.agreement.kicker}</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-title text-4xl uppercase leading-none sm:text-5xl">{t.agreement.title(idParam)}</h1>
            {p && <Badge tone={TONE[p.status.tag]}>{t.status[p.status.tag]}</Badge>}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:px-6">
        {pact.isLoading && <p className="text-muted">{t.agreement.loading}</p>}
        {(id === null || pact.isError) && <p className="rounded-xl bg-paper p-4">{t.agreement.notFound}</p>}

        {p && (
          <>
            <p className="text-lg">
              {t.agreement.lead(rate(p.rate).slice(0, 4), usdShort(p.notional), p.periods, fmtPeriod(p.period_secs, t))}
            </p>

            <Card title={t.agreement.terms}>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
                <Term k={t.agreement.rate} v={`S/ ${rate(p.rate)}`} />
                <Term k={t.agreement.perPayment} v={`US$ ${usdShort(p.notional)}`} />
                <Term k={t.agreement.payments} v={`${p.settled} / ${p.periods} · ${fmtPeriod(p.period_secs, t)}`} />
                <Term k={t.agreement.collateral} v={`${usd(p.collateral)} USDC`} />
              </dl>
              {range && (
                <p className="mt-3 text-sm text-muted tabular-nums">
                  {t.agreement.range} S/ {range.lo.toFixed(2)} – {range.hi.toFixed(2)}
                </p>
              )}
            </Card>

            <Card title={t.agreement.parties}>
              <dl className="grid gap-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">{t.agreement.buyer}</dt>
                  <dd>{party(buyer)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">{t.agreement.seller}</dt>
                  <dd>{party(seller)}</dd>
                </div>
              </dl>
            </Card>

            <Card title={t.agreement.timeline}>
              {timeline.data === null ? (
                <p className="text-sm text-muted">{t.agreement.retention}</p>
              ) : !timeline.data ? (
                <p className="text-sm text-muted">{t.agreement.loading}</p>
              ) : (
                <ol className="space-y-3">
                  {timeline.data.map((e) => (
                    <TimelineItem key={`${e.tx}-${e.name}-${String(e.value.period ?? "")}`} e={e} />
                  ))}
                </ol>
              )}
            </Card>

            <a className="inline-flex items-center gap-1 text-sm underline underline-offset-4" href={explorer("contract", IDS.separa)} target="_blank">
              {t.agreement.contract} <ExternalLink size={12} />
            </a>
          </>
        )}
      </main>
    </div>
  );
}

function TimelineItem({ e }: { e: PactEvent }) {
  const t = useT();
  const when = new Date(e.at).toLocaleString(t.locale, { dateStyle: "medium", timeStyle: "medium" });
  let title: string;
  let detail: string | null = null;
  let tone = "";
  if (e.name === "offer_created") title = t.agreement.created;
  else if (e.name === "pact_matched") title = t.agreement.matched;
  else if (e.name === "period_settled") {
    const payout = BigInt(e.value.payout as bigint);
    title = t.agreement.settled(Number(e.value.period), rate(oracleToRate(BigInt(e.value.price as bigint))));
    detail = payout === 0n ? t.agreement.nobody : payout > 0n ? t.agreement.toBuyer(usd(payout)) : t.agreement.toSeller(usd(-payout));
    tone = payout === 0n ? "text-muted" : "text-ink";
  } else {
    title = t.agreement.finished(usd(BigInt(e.value.maker_refund as bigint)), usd(BigInt(e.value.taker_refund as bigint)));
  }
  return (
    <li className="rounded-xl bg-sand p-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <a className="inline-flex items-center gap-1 text-xs text-muted underline" href={explorer("tx", e.tx)} target="_blank">
          {t.agreement.seeTx} <ExternalLink size={11} />
        </a>
      </div>
      {detail && <p className={`mt-1 tabular-nums ${tone}`}>{detail}</p>}
      <p className="mt-1 text-xs text-muted tabular-nums">{when}</p>
    </li>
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
