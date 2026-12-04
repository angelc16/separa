"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { IDS, explorer } from "@/lib/config";
import { pactResult, useAccount, useFaucet, useNow, usePactHistory, usePacts, useSpot, useTotalResult, useTx } from "@/lib/hooks";
import {
  type Pact,
  coveredMove,
  lotOptions,
  myCollateral,
  mySide,
  nextFixing,
  oracleToRate,
  payoutFor,
  periodPayout,
  rangeForMove,
  rate,
  signedUsd,
  takeCollateral,
  usd,
  usdShort,
} from "@/lib/separa";
import { type Dict, useT } from "@/lib/i18n";
import { call } from "@/lib/stellar";
import { otherSide, useCase } from "./case";
import { useWallet } from "./providers";
import { useDemoTaker } from "./quick-demo";
import { PayoutButton, PayoutList, usePayoutRows } from "./payout";
import { ShareOffer } from "./share-offer";
import { clsx } from "./clsx";
import { Badge, Button, Card, Spinner, short } from "./ui";

const toneOf = (v: bigint) => (v > 0n ? "text-good" : v < 0n ? "text-loss" : "text-muted");

export const fmtPeriod = (s: bigint, t: Dict) => {
  const n = Number(s);
  if (n < 60) return t.common.sec(n);
  if (n < 3600) return t.common.min(Math.round(n / 60));
  if (n < 86_400) return t.common.hours(Math.round(n / 3600));
  return t.common.days(Math.round(n / 86_400));
};

const fmtLeft = (secs: number) => {
  if (secs >= 86_400) return `${Math.floor(secs / 86_400)} d ${Math.floor((secs % 86_400) / 3600)} h`;
  if (secs >= 3600) return `${Math.floor(secs / 3600)} h ${Math.floor((secs % 3600) / 60)} min`;
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
};

const volume = (p: Pact) => p.notional * BigInt(p.periods);

export const coverPct = (p: Pact) => Math.round(coveredMove(Number(p.notional), p.periods, Number(p.collateral)));


export function Market() {
  const t = useT();
  const { address, connect } = useWallet();
  const { side } = useCase();
  const pacts = usePacts();
  const spot = useSpot();
  const now = useNow();
  const acc = useAccount(address);
  const [taking, setTaking] = useState<Pact | null>(null);
  const funded = !address || (acc.data?.usdc ?? 0) >= 100;
  const take = useTx(
    ({ id, notional }: { id: bigint; notional: bigint }) =>
      call(address!, IDS.separa, "take_offer", { taker: address, id, notional }),
    t.market.ok,
  );
  const open = (pacts.data ?? []).filter((p) => p.status.tag === "Open" && (now === 0 || Number(p.expires_at) > now));
  const forMe = open
    .filter((p) => p.maker_side.tag === otherSide(side))
    .sort((a, b) => (side === "BuyUsd" ? Number(a.rate - b.rate) : Number(b.rate - a.rate)));
  const mineVol = open.filter((p) => p.maker_side.tag === side).reduce((acc, p) => acc + volume(p), 0n);
  const otherVol = forMe.reduce((acc, p) => acc + volume(p), 0n);
  const totalVol = mineVol + otherVol;
  const otherPct = totalVol > 0n ? Number((otherVol * 1000n) / totalVol) / 10 : 50;
  const balanceText =
    totalVol === 0n
      ? t.market.empty
      : Math.abs(otherPct - 50) < 5
        ? t.market.even
        : otherVol > mineVol
          ? t.market.plenty
          : t.market.scarce;

  return (
    <Card title={t.market.title} subtitle={t.market.subtitle}>
      {forMe.length === 0 ? (
        <p className="rounded-xl bg-sand px-4 py-6 text-center text-muted">
          {pacts.isLoading ? t.market.loading : t.market.nobody}
        </p>
      ) : (
        <ul className="space-y-2">
          {forMe.map((p, i) => {
            const mine = p.maker === address;
            return (
              <li key={String(p.id)} className="flex items-center justify-between gap-3 rounded-xl bg-sand px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="whitespace-nowrap font-title text-2xl tabular-nums">S/ {rate(p.rate)}</span>
                    {i === 0 && <span className="text-xs font-semibold text-good">{t.common.best}</span>}
                  </div>
                  <p className="text-sm font-medium tabular-nums">{t.market.perPayment(usdShort(p.notional))}</p>
                  <p className="text-xs text-muted tabular-nums">
                    <span className="whitespace-nowrap">{t.market.payments(p.periods, fmtPeriod(p.period_secs, t))}</span>
                  </p>
                </div>
                {mine ? (
                  <Badge>{t.common.yourOffer}</Badge>
                ) : (
                  <Button
                    className="shrink-0"
                    variant={i === 0 && funded ? "primary" : "ghost"}
                    onClick={() => (address ? setTaking(p) : void connect())}
                  >
                    {t.market.take}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {totalVol > 0n && (
        <div className="mt-5">
          <p className="text-sm">{balanceText}</p>
          <div
            className="mt-2 flex h-2 overflow-hidden rounded-full bg-ink/10"
            role="img"
            aria-label={t.market.balanceAria(usd(mineVol), usd(otherVol))}
          >
            <div className="bg-accent" style={{ width: `${100 - otherPct}%` }} />
            <div className="bg-ink" style={{ width: `${otherPct}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-muted tabular-nums">
            <span>{t.market.yourSideVol(usdShort(mineVol))}</span>
            <span>{t.market.otherSideVol(usdShort(otherVol))}</span>
          </div>
        </div>
      )}
      {taking && (
        <TakeSheet
          offer={taking}
          spot={spot.data?.price}
          pending={take.isPending}
          onClose={() => setTaking(null)}
          onConfirm={(notional) => take.mutate({ id: taking.id, notional }, { onSuccess: () => setTaking(null) })}
        />
      )}
    </Card>
  );
}

function TakeSheet({
  offer,
  spot,
  pending,
  onClose,
  onConfirm,
}: {
  offer: Pact;
  spot?: bigint;
  pending: boolean;
  onClose: () => void;
  onConfirm: (notional: bigint) => void;
}) {
  const t = useT();
  const { address } = useWallet();
  const { side } = useCase();
  const acc = useAccount(address);
  const faucet = useFaucet(address);
  const ref = useRef<HTMLDialogElement>(null);
  const lots = lotOptions(offer.notional);
  const balance = acc.data ? BigInt(Math.floor(acc.data.usdc * 1e7)) : null;
  const fits = (n: bigint) => balance === null || takeCollateral(offer, n) <= balance;
  const affordable = lots.filter(fits);
  const [picked, setPicked] = useState<bigint | null>(null);
  const amount = picked ?? affordable[0] ?? offer.notional;
  const deposit = takeCollateral(offer, amount);
  const canPay = fits(amount);
  const busy = pending || faucet.isPending;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const diff = spot !== undefined ? offer.rate - spot : null;

  return (
    <dialog
      ref={ref}
      aria-labelledby="take-title"
      onClose={onClose}
      onCancel={(e) => busy && e.preventDefault()}
      onClick={(e) => e.target === ref.current && !busy && ref.current.close()}
      className="mx-auto mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-paper p-0 text-ink backdrop:bg-ink/50 sm:m-auto sm:w-[min(28rem,calc(100vw-2rem))] sm:rounded-2xl"
    >
      <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 id="take-title" className="font-title text-2xl leading-tight tabular-nums">
          {t.market.takeTitle(rate(offer.rate))}
        </h2>
        <p className="mt-1 text-sm text-muted">{t.side.hint[side]}</p>

        {lots.length > 1 && (
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">{t.market.amount}</legend>
            <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2">
              {lots
                .slice()
                .reverse()
                .map((n) => (
                  <button
                    key={String(n)}
                    type="button"
                    aria-pressed={n === amount}
                    disabled={busy || !fits(n)}
                    onClick={() => setPicked(n)}
                    className="min-h-11 rounded-lg border border-ink/20 text-sm font-semibold tabular-nums transition disabled:opacity-35 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-sand"
                  >
                    {usdShort(n)}
                  </button>
                ))}
            </div>
          </fieldset>
        )}

        <dl className="mt-5 space-y-2 rounded-xl bg-sand p-4 text-sm">
          <SheetRow k={t.market.perPaymentLabel} v={`US$ ${usdShort(amount)}`} />
          <SheetRow k={t.market.paymentsLabel} v={t.market.payments(offer.periods, fmtPeriod(offer.period_secs, t))} />
          <SheetRow
            k={t.market.rangeLabel}
            v={(() => {
              const r = rangeForMove(Number(offer.rate) / 1e7, coverPct(offer));
              return `S/ ${r.lo.toFixed(2)} – ${r.hi.toFixed(2)}`;
            })()}
          />
          {spot !== undefined && diff !== null && (
            <SheetRow
              k={t.market.todayLabel}
              v={
                Math.abs(Number(diff)) < 5_000
                  ? t.market.todaySame(rate(spot))
                  : t.market.todayV(rate(spot), (Math.abs(Number(diff)) / 1e7).toFixed(3), diff >= 0n)
              }
            />
          )}
          <div className="border-t border-ink/10 pt-2" />
          <SheetRow k={t.market.depositLabel} v={`${usdShort(deposit)} USDC`} strong />
          <SheetRow k={t.market.maxLossLabel} v={`${usdShort(deposit)} USDC`} />
          {balance !== null && (
            <SheetRow k={t.market.balanceLabel} v={`${usdShort(balance)} USDC`} tone={canPay ? undefined : "loss"} />
          )}
        </dl>
        <p className="mt-2 text-xs text-muted">{t.market.returns}</p>
        {!canPay && (
          <p className="mt-3 rounded-xl bg-loss/10 px-3 py-2 text-sm text-loss" role="status">
            {t.market.short}
          </p>
        )}

        <div className="mt-5 grid grid-cols-[auto_1fr] gap-2">
          <Button variant="ghost" disabled={busy} onClick={() => ref.current?.close()}>
            {t.market.cancel}
          </Button>
          {canPay ? (
            <Button loading={pending} disabled={faucet.isPending} onClick={() => onConfirm(amount)}>
              {t.market.confirm(usdShort(deposit))}
            </Button>
          ) : (
            <Button loading={faucet.isPending} onClick={() => faucet.mutate(undefined)}>
              {t.market.getUsdc}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}

function SheetRow({ k, v, strong, tone }: { k: string; v: string; strong?: boolean; tone?: "loss" }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="shrink-0 text-muted">{k}</dt>
      <dd className={clsx("min-w-0 text-right tabular-nums", strong ? "font-semibold" : "font-medium", tone === "loss" && "text-loss")}>{v}</dd>
    </div>
  );
}

/** "active": arriba, solo si hay acuerdos. "empty": abajo, solo el estado vacío. */
export function MyPacts({ slot }: { slot: "active" | "empty" }) {
  const t = useT();
  const { address, restoring } = useWallet();
  const pacts = usePacts();
  const spot = useSpot();
  const now = useNow();
  const settle = useTx((id: bigint) => call<number>(address!, IDS.separa, "settle", { id }), t.pacts.okSettle);
  const cancel = useTx(
    (id: bigint) => call(address!, IDS.separa, "cancel_offer", { maker: address, id }),
    t.pacts.okCancel,
  );

  const mine = (pacts.data ?? []).filter((p) => !!address && (p.maker === address || p.taker === address));
  const total = useTotalResult(mine, address);
  const [tab, setTab] = useState<"pacts" | "payouts">("pacts");
  const payouts = usePayoutRows();

  // Sesión recordada o acuerdos aún cargando: el loader ocupa el lugar de "Mis acuerdos".
  if (restoring || (address && pacts.isLoading)) {
    return slot === "active" ? (
      <Card title={t.pacts.title}>
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spinner size={15} /> {t.pacts.loading}
        </p>
      </Card>
    ) : null;
  }
  if (!address) return null;
  if ((slot === "active") !== mine.length > 0) return null;

  return (
    <Card
      title={t.pacts.title}
      subtitle={t.pacts.subtitle}
      actions={
        mine.some((p) => p.settled > 0) && (
          <div className="text-right">
            <div className="text-xs text-muted">{t.pacts.total}</div>
            <div className={clsx("font-title text-2xl tabular-nums", toneOf(total.total))}>
              {signedUsd(total.total)} <span className="text-sm">USDC</span>
            </div>
            {total.unknown > 0 && <div className="text-xs text-muted">{t.pacts.unknown(total.unknown)}</div>}
            <PayoutButton />
          </div>
        )
      }
    >
      <div role="tablist" aria-label={t.pacts.tabsLabel} className="mb-4 flex gap-6 border-b border-ink/10">
        {(["pacts", "payouts"] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => setTab(id)}
            className={clsx(
              "-mb-px border-b-2 pb-2 text-sm font-semibold transition",
              tab === id ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {id === "pacts" ? t.pacts.tabPacts(mine.length) : t.pacts.tabPayouts(payouts.data?.length)}
          </button>
        ))}
      </div>
      {tab === "pacts" ? (
        <div role="tabpanel" id="panel-pacts" aria-labelledby="tab-pacts">
        {mine.length === 0 ? (
          <p className="text-sm text-muted">{t.pacts.none}</p>
        ) : (
          <ul className="space-y-3">
            {mine.map((p) => (
              <PactRow
                key={String(p.id)}
                p={p}
                me={address}
                now={now}
                spot={spot.data?.price}
                onSettle={() => settle.mutate(p.id)}
                onCancel={() => cancel.mutate(p.id)}
                busy={settle.isPending || cancel.isPending}
              />
            ))}
          </ul>
        )}
        </div>
      ) : (
        <div role="tabpanel" id="panel-payouts" aria-labelledby="tab-payouts">
          <PayoutList rows={payouts.data} loading={payouts.isLoading} />
        </div>
      )}
    </Card>
  );
}

function PactRow({ p, me, now, spot, onSettle, onCancel, busy }: {
  p: Pact;
  me: string;
  now: number;
  spot?: bigint;
  onSettle: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const t = useT();
  const side = mySide(p, me)!;
  const tone = { Open: "sky", Active: "emerald", Cancelled: "zinc", Finished: "zinc" } as const;
  const fix = Number(nextFixing(p));
  const due = now > 0 && p.status.tag === "Active" && fix <= now;
  let mtm: bigint | null = null;
  if (p.status.tag === "Active" && spot) {
    const toBuyer = periodPayout(p.notional, p.rate, spot);
    mtm = side === "BuyUsd" ? toBuyer : -toBuyer;
  }
  const other = p.maker === me ? p.taker : p.maker;
  const demoTaker = useDemoTaker();
  const otherLabel = other && other === demoTaker.data ? t.quick.counterparty : t.pacts.counterparty(short(other));
  const hist = usePactHistory(p);
  const result = pactResult(p, me, hist.data);

  return (
    <li className="rounded-xl bg-sand p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link href={`/acuerdo/${p.id}`} className="font-semibold underline-offset-4 hover:underline" title={t.agreement.publicLink}>
            #{String(p.id)}
          </Link>
          <Badge tone={tone[p.status.tag]}>{t.status[p.status.tag]}</Badge>
          <Badge>{t.side.label[side]}</Badge>
        </div>
        <a className="inline-flex items-center gap-1 text-xs text-muted underline" href={explorer("contract", IDS.separa)} target="_blank">
          {t.common.contract} <ExternalLink size={11} />
        </a>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-base sm:grid-cols-4">
        <Stat label={t.pacts.rate} value={`S/ ${rate(p.rate)}`} />
        <Stat label={t.pacts.perPeriod} value={`US$ ${usd(p.notional)}`} />
        {p.status.tag === "Open" ? (
          <Stat label={t.pacts.payments} value={t.pacts.schedule(p.periods, fmtPeriod(p.period_secs, t))} />
        ) : (
          <Stat label={t.pacts.progress} value={`${p.settled} / ${p.periods} · ${fmtPeriod(p.period_secs, t)}`} />
        )}
        <Stat label={t.pacts.yourCollateral} value={`${usd(p.status.tag === "Finished" ? p.collateral : myCollateral(p, me))} USDC`} />
      </dl>

      {p.settled > 0 && (
        <div className="mt-3 rounded-lg bg-paper p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-base font-semibold">{p.status.tag === "Finished" ? t.pacts.final : t.pacts.soFar}</div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                <span className="flex gap-1" aria-hidden>
                  {Array.from({ length: p.periods }, (_, i) => {
                    const h = hist.data?.find((x) => x.period === i + 1);
                    const v = h ? payoutFor(h.payout, side) : null;
                    return (
                      <span
                        key={i}
                        className={clsx(
                          "size-2.5 rounded-full",
                          i >= p.settled ? "border border-ink/25" : v === null || v === 0n ? "bg-ink/30" : v > 0n ? "bg-good" : "bg-loss",
                        )}
                      />
                    );
                  })}
                </span>
                {t.pacts.ofPayments(p.settled, p.periods)}
              </div>
            </div>
            <span className={clsx("font-title text-3xl leading-none tabular-nums", result !== null && toneOf(result))}>
              {result === null ? (hist.isLoading ? "…" : t.pacts.unavailable) : signedUsd(result)}
              {result !== null && <span className="ml-1 text-base">USDC</span>}
            </span>
          </div>
          {hist.data && hist.data.length > 0 && (
            <details className="group mt-3 border-t border-ink/10 pt-2">
              <summary className="cursor-pointer list-none text-xs font-medium text-muted hover:text-ink">
                <span className="inline-block transition group-open:rotate-90">▸</span> {t.pacts.detail}
              </summary>
              <ul className="mt-2 space-y-1 text-sm">
                {hist.data.map((h) => {
                  const v = payoutFor(h.payout, side);
                  return (
                    <li key={h.period} className="flex justify-between gap-3 tabular-nums">
                      <span className="text-muted">
                        {t.pacts.payment(h.period, rate(oracleToRate(h.price)), rate(p.rate))}
                      </span>
                      <span className={clsx("whitespace-nowrap", toneOf(v))}>
                        {v === 0n ? t.pacts.nobodyPays : v > 0n ? t.pacts.received(usd(v)) : t.pacts.paid(usd(-v))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
          {hist.data === null && <p className="mt-2 text-xs text-muted">{t.pacts.retention}</p>}
        </div>
      )}

      {p.status.tag === "Active" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-paper p-4">
          <div>
            <div className="text-base">
              {t.pacts.next}{" "}
              <b>{due ? t.pacts.due : t.pacts.inTime(fmtLeft(fix - now))}</b>
            </div>
            {mtm !== null && (
              <div className="text-xs text-muted">
                {t.pacts.ifStays(rate(spot!))}{" "}
                {mtm === 0n ? t.pacts.nobodyPays : mtm > 0n ? t.pacts.youGet(usd(mtm)) : t.pacts.youPay(usd(-mtm))}
                {" "}· {otherLabel}
              </div>
            )}
          </div>
          <Button size="sm" disabled={!due || busy} onClick={onSettle}>
            {t.pacts.settle}
          </Button>
        </div>
      )}
      {p.status.tag === "Open" && p.maker === me && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-paper p-4">
          <div>
            <div className="text-base font-semibold">{t.pacts.waiting}</div>
            <div className="text-xs text-muted">
              {now > 0 && Number(p.expires_at) > now && <>{t.pacts.expiresIn(fmtPeriod(p.expires_at - BigInt(now), t))} · </>}
              {(() => {
                const r = rangeForMove(Number(p.rate) / 1e7, coverPct(p));
                return t.pacts.coversRange(r.lo.toFixed(2), r.hi.toFixed(2));
              })()}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ShareOffer p={p} variant="primary" size="sm" />
            <Button variant="danger" size="sm" disabled={busy} onClick={onCancel}>
              {t.pacts.cancel}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
