"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { IDS, explorer } from "@/lib/config";
import { pactResult, useNow, usePactHistory, usePacts, useSpot, useTotalResult, useTx } from "@/lib/hooks";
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
  rate,
  signedUsd,
  takeCollateral,
  usd,
} from "@/lib/separa";
import { type Dict, useT } from "@/lib/i18n";
import { call } from "@/lib/stellar";
import { otherSide, useCase } from "./case";
import { useWallet } from "./providers";
import { clsx } from "./clsx";
import { Badge, Button, Card, short } from "./ui";

const toneOf = (v: bigint) => (v > 0n ? "text-good" : v < 0n ? "text-loss" : "text-muted");

const fmtPeriod = (s: bigint, t: Dict) => {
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

const coverPct = (p: Pact) => Math.round(coveredMove(Number(p.notional), p.periods, Number(p.collateral)));

const isDemoPeriod = (p: Pact) => p.period_secs < 3600n;

export function Market() {
  const t = useT();
  const { address, connect } = useWallet();
  const { side } = useCase();
  const pacts = usePacts();
  const spot = useSpot();
  const now = useNow();
  const [amounts, setAmounts] = useState<Record<string, bigint>>({});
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
            const lots = lotOptions(p.notional);
            const amount = lots.includes(amounts[String(p.id)]) ? amounts[String(p.id)] : p.notional;
            const diff = spot.data ? Number(p.rate - spot.data.price) / 1e7 : null;
            return (
              <li
                key={String(p.id)}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 rounded-xl bg-sand px-4 py-3 sm:grid-cols-[8rem_1fr_auto]"
              >
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-title text-2xl tabular-nums">S/ {rate(p.rate)}</span>
                  </div>
                  <div className="text-xs text-muted tabular-nums">
                    {i === 0 ? <b className="text-good">{t.common.best}</b> : null}
                    {i === 0 && diff !== null ? " · " : null}
                    {diff !== null && t.market.vsToday(`${diff >= 0 ? "+" : "−"}${Math.abs(diff).toFixed(3)}`)}
                  </div>
                </div>
                <div className="col-span-2 row-start-2 min-w-0 text-sm tabular-nums sm:col-span-1 sm:row-start-auto">
                  <div className="font-medium">{t.market.perPayment(usd(p.notional))}</div>
                  <div className="text-muted">
                    <span className="whitespace-nowrap">{t.market.payments(p.periods, fmtPeriod(p.period_secs, t))}</span> ·{" "}
                    <span className="whitespace-nowrap">{t.market.guarantee(usd(p.collateral))}</span> ·{" "}
                    <span className="whitespace-nowrap">{t.market.covers(coverPct(p))}</span>
                    {isDemoPeriod(p) && (
                      <span className="ml-2 rounded-full bg-ink/8 px-2 py-0.5 text-xs font-semibold text-ink">{t.market.demo}</span>
                    )}
                  </div>
                </div>
                {mine ? (
                  <Badge>{t.common.yourOffer}</Badge>
                ) : (
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-2">
                      {lots.length > 1 && (
                        <select
                          aria-label={t.market.amount}
                          className="rounded-lg border border-ink/15 bg-paper px-2 py-1.5 text-sm tabular-nums"
                          value={String(amount)}
                          onChange={(e) => setAmounts((a) => ({ ...a, [String(p.id)]: BigInt(e.target.value) }))}
                        >
                          {lots.map((n) => (
                            <option key={String(n)} value={String(n)}>
                              US$ {usd(n)}
                            </option>
                          ))}
                        </select>
                      )}
                      <Button
                        variant={i === 0 ? "primary" : "ghost"}
                        disabled={!!address && take.isPending}
                        onClick={() => (address ? take.mutate({ id: p.id, notional: amount }) : void connect())}
                      >
                        {t.market.take}
                      </Button>
                    </div>
                    {amount !== p.notional && (
                      <span className="text-xs text-muted tabular-nums">{t.market.deposit(usd(takeCollateral(p, amount)))}</span>
                    )}
                  </div>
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
            <span>{t.market.yourSideVol(usd(mineVol))}</span>
            <span>{t.market.otherSideVol(usd(otherVol))}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

export function MyPacts() {
  const t = useT();
  const { address } = useWallet();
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

  if (!address) return null;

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
          </div>
        )
      }
    >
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
  const hist = usePactHistory(p);
  const result = pactResult(p, me, hist.data);

  return (
    <li className="rounded-xl bg-sand p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold">#{String(p.id)}</span>
          <Badge tone={tone[p.status.tag]}>{t.status[p.status.tag]}</Badge>
          <Badge>{t.side.label[side]}</Badge>
        </div>
        <a className="inline-flex items-center gap-1 text-xs text-muted underline" href={explorer("contract", IDS.separa)} target="_blank">
          {t.common.contract} <ExternalLink size={11} />
        </a>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        <Stat label={t.pacts.rate} value={`S/ ${rate(p.rate)}`} />
        <Stat label={t.pacts.perPeriod} value={`US$ ${usd(p.notional)}`} />
        <Stat label={t.pacts.progress} value={`${p.settled} / ${p.periods} · ${fmtPeriod(p.period_secs, t)}`} />
        <Stat label={t.pacts.yourCollateral} value={`${usd(p.status.tag === "Finished" ? p.collateral : myCollateral(p, me))} USDC`} />
      </dl>

      {p.settled > 0 && (
        <div className="mt-3 rounded-lg bg-paper p-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold">{p.status.tag === "Finished" ? t.pacts.final : t.pacts.soFar}</span>
            <span className={clsx("font-title text-xl tabular-nums", result !== null && toneOf(result))}>
              {result === null ? (hist.isLoading ? "…" : t.pacts.unavailable) : `${signedUsd(result)} USDC`}
            </span>
          </div>
          {hist.data && hist.data.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs">
              {hist.data.map((h) => {
                const v = payoutFor(h.payout, side);
                return (
                  <li key={h.period} className="flex justify-between gap-3 tabular-nums">
                    <span className="text-muted">
                      {t.pacts.payment(h.period, rate(oracleToRate(h.price)), rate(p.rate))}
                    </span>
                    <span className={toneOf(v)}>
                      {v === 0n ? t.pacts.nobodyPays : v > 0n ? t.pacts.received(usd(v)) : t.pacts.paid(usd(-v))}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {hist.data === null && <p className="mt-1 text-xs text-muted">{t.pacts.retention}</p>}
        </div>
      )}

      {p.status.tag === "Active" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-paper p-3 text-sm">
          <div>
            <div>
              {t.pacts.next}{" "}
              <b>{due ? t.pacts.due : t.pacts.inTime(fmtLeft(fix - now))}</b>
            </div>
            {mtm !== null && (
              <div className="text-xs text-muted">
                {t.pacts.ifStays(rate(spot!))}{" "}
                {mtm === 0n ? t.pacts.nobodyPays : mtm > 0n ? t.pacts.youGet(usd(mtm)) : t.pacts.youPay(usd(-mtm))}
                {" "}· {t.pacts.counterparty(short(other))}
              </div>
            )}
          </div>
          <Button disabled={!due || busy} onClick={onSettle}>
            {t.pacts.settle}
          </Button>
        </div>
      )}
      {p.status.tag === "Open" && p.maker === me && (
        <div className="mt-3 flex justify-end">
          <Button variant="danger" disabled={busy} onClick={onCancel}>
            {t.pacts.cancel}
          </Button>
        </div>
      )}
    </li>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
