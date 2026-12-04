"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { enUS, es as esLocale } from "date-fns/locale";
import { Check, ChevronDown, Droplets, ExternalLink, Fingerprint, Link2, LogOut, Play, Square } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { DEMO_MODE, IDS, REFLECTOR_MAINNET, explorerAddress, explorerMainnet } from "@/lib/config";
import { DEMO_OFFER, scriptStartFor } from "@/lib/demo";
import { SCRIPT, playScript, postDemoPrice, stopScript, useScript } from "@/lib/demo-script";
import { useAccount, useConfig, useDemoOverride, useFaucet, useNow, usePacts, useSpot, useTx } from "@/lib/hooks";
import { apiMessage, useLang, useT } from "@/lib/i18n";
import { COVER_LEVELS, type CoverPct, LOT_USD, collateralForMove, rangeForMove, rate, toUnits, usd } from "@/lib/separa";
import { passkeysSupported } from "@/lib/passkey";
import { addUsdcTrustline, call } from "@/lib/stellar";
import { otherSide, useCase } from "./case";
import { clsx } from "./clsx";
import { LangToggle } from "./lang-toggle";
import { Logo } from "./logo";
import { Scenarios } from "./scenarios";
import { useWallet } from "./providers";
import { Badge, Button, Card, Field, Spinner, inputCls, short } from "./ui";

export function Header() {
  const t = useT();
  const { address, restoring, connect, disconnect } = useWallet();
  const acc = useAccount(address);
  return (
    <header className="bg-wall text-wall-ink">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
        <Link href="/" aria-label={t.header.home} className="shrink-0">
          <Logo tone="dark" />
        </Link>
        <div className="flex min-w-0 items-center justify-end gap-2 sm:gap-6">
          <Link href="/#como-funciona" className="hidden text-[0.9375rem] hover:underline sm:inline">
            {t.header.how}
          </Link>
          <div className="hidden sm:block">
            <LangToggle />
          </div>
          {address ? (
            <div className="inline-flex min-w-0 items-center rounded-full border border-wall-muted/40 text-sm">
              <a
                className="flex min-w-0 items-baseline gap-2 whitespace-nowrap py-2.5 pl-3 pr-2.5 hover:underline"
                href={explorerAddress(address)}
                target="_blank"
                title={address}
              >
                <span className="hidden font-mono text-xs text-wall-muted sm:inline">{short(address)}</span>
                <span className="font-semibold tabular-nums">
                  {acc.data
                    ? `${acc.data.usdc.toLocaleString(t.locale, { maximumFractionDigits: 2 })} USDC`
                    : "…"}
                </span>
              </a>
              <button
                type="button"
                className="grid size-10 place-items-center rounded-full border-l border-wall-muted/40 hover:bg-wall-ink/10"
                onClick={disconnect}
                title={t.header.disconnect}
                aria-label={t.header.disconnect}
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : restoring ? (
            <span
              role="status"
              className="inline-flex items-center gap-2 rounded-full border border-wall-muted/40 px-4 py-2.5 text-sm text-wall-muted"
            >
              <Spinner size={15} /> {t.header.restoring}
            </span>
          ) : (
            <Button variant="light" onClick={connect}>
              <Fingerprint size={16} /> {t.header.connect}
            </Button>
          )}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 pb-5 pt-1 sm:px-6 sm:pb-7 sm:pt-2">
        <h1 className="font-title text-3xl uppercase leading-none sm:text-5xl">{t.header.title}</h1>
        <p className="text-sm text-wall-muted">{t.common.testnetBadge}</p>
      </div>
    </header>
  );
}

export function AppFooter() {
  const t = useT();
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pb-8 text-sm text-muted sm:px-6">
      <LangToggle tone="light" className="sm:hidden" />
      <span>{t.common.footerLeft}</span>
      <span>{t.common.footerRight}</span>
    </footer>
  );
}

export function SpotCard() {
  const { t, lang } = useLang();
  const spot = useSpot();
  const cfg = useConfig();
  const demo = useDemoOverride();
  const now = useNow();
  const age = spot.data && now ? Math.max(0, now - spot.data.ts) : null;
  const read = spot.data
    ? new Date(spot.data.ts * 1000).toLocaleTimeString(t.locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : null;
  return (
    <Card title={t.spot.title}>
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <span className="font-title text-5xl tracking-tight tabular-nums">
          {spot.data ? `S/ ${rate(spot.data.price)}` : spot.isError ? t.spot.noPrice : "…"}
        </span>
        {demo.data != null ? (
          <Badge tone="amber">{t.spot.demoPrice}</Badge>
        ) : (
          age !== null && (
            <Badge tone={age > 900 ? "red" : "emerald"}>
              {age > 900
                ? t.spot.stale
                : t.spot.ago(formatDistanceToNowStrict(spot.data!.ts * 1000, { locale: lang === "en" ? enUS : esLocale }))}
            </Badge>
          )
        )}
        {read && <span className="text-xs text-muted tabular-nums">{read}</span>}
      </div>
      {demo.data != null && <p className="mt-2 text-sm text-accent-deep">{t.spot.demoNote}</p>}
      {cfg.data && (
        <p className="mt-3 text-sm">{t.spot.method(cfg.data.twap_records, Math.round(Number(cfg.data.max_staleness) / 60))}</p>
      )}
      <p className="mt-2 text-xs text-muted">{t.spot.note}</p>
      <p className="mt-2 text-xs text-muted">
        {t.spot.source}{" "}
        <a className="-my-3 inline-flex items-center gap-0.5 py-3 font-semibold text-ink underline" href={explorerMainnet(REFLECTOR_MAINNET)} target="_blank">
          Reflector <ExternalLink size={11} />
        </a>
        {t.spot.sourceWhat}
      </p>
    </Card>
  );
}

const MOBILE_QUERY = "(pointer: coarse) and (max-width: 900px)";
const subscribeMobile = (cb: () => void) => {
  const m = matchMedia(MOBILE_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
function useIsMobile() {
  return useSyncExternalStore(subscribeMobile, () => matchMedia(MOBILE_QUERY).matches, () => false);
}

const noop = () => () => {};
function usePasskeys() {
  return useSyncExternalStore(noop, passkeysSupported, () => true);
}

function MobileNotice() {
  const t = useT();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast.success(t.onboarding.copied);
    } catch {
      toast.error(location.href);
    }
  };
  return (
    <section className="rounded-2xl bg-ink p-5 text-sand" aria-labelledby="mobile-title">
      <h2 id="mobile-title" className="font-title text-2xl leading-tight">
        {t.onboarding.mobileTitle}
      </h2>
      <p className="mt-2 text-sm text-wall-muted">{t.onboarding.mobileText}</p>
      <Button variant="light" className="mt-4" onClick={copy}>
        <Link2 size={14} /> {t.onboarding.copyLink}
      </Button>
    </section>
  );
}

export function Onboarding() {
  const t = useT();
  const mobile = useIsMobile();
  const passkeys = usePasskeys();
  const { address, kind, restoring, connect } = useWallet();
  const acc = useAccount(address);
  const trust = useTx(() => addUsdcTrustline(address!), t.onboarding.okTrust);
  const faucet = useFaucet(address);

  const a = acc.data;
  const enter = {
    done: !!address,
    label: t.onboarding.connect,
    action: (
      <Button onClick={() => void connect()}>
        <Fingerprint size={14} /> {t.onboarding.connectBtn}
      </Button>
    ),
  };
  const usdc = {
    done: !!address && (a?.usdc ?? 0) >= 100,
    label: t.onboarding.usdc,
    action: (
      <Button loading={faucet.isPending} onClick={() => faucet.mutate(undefined)}>
        {!faucet.isPending && <Droplets size={14} />} {t.onboarding.usdcBtn}
      </Button>
    ),
  };
  const classicOnly = [
    {
      done: !!a?.trustline,
      label: t.onboarding.trust,
      action: (
        <Button disabled={trust.isPending} onClick={() => trust.mutate(undefined)}>
          <Link2 size={14} /> {t.onboarding.trustBtn}
        </Button>
      ),
    },
  ];
  const steps = kind === "classic" ? [enter, ...classicOnly, usdc] : [enter, usdc];

  if (restoring) return null;
  if (mobile && !address && !passkeys) return <MobileNotice />;
  // En modo demo, sin cuenta, la tarjeta "Pruébalo" ya ofrece entrar; el header mantiene el camino manual.
  if (DEMO_MODE && !address) return null;
  if (address && !a) return null;
  if (steps.every((s) => s.done)) return null;
  const current = steps.findIndex((s) => !s.done);

  return (
    <section className="rounded-2xl bg-ink p-5 text-sand sm:p-6" aria-labelledby="setup-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="setup-title" className="font-title text-2xl leading-tight">
          {t.onboarding.title}
        </h2>
        <p className="text-sm text-wall-muted">{t.onboarding.subtitle(steps.length)}</p>
      </div>
      <ol className={clsx("mt-5 grid gap-3", steps.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2")}>
        {steps.map((s, i) => {
          const active = i === current;
          return (
            <li
              key={s.label}
              aria-current={active ? "step" : undefined}
              className={clsx(
                "flex flex-col gap-3 rounded-xl p-4",
                active ? "bg-sand text-ink" : "bg-white/5 text-wall-muted",
              )}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span
                  className={clsx(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs",
                    s.done ? "bg-good text-white" : active ? "bg-accent text-white" : "bg-white/10",
                  )}
                >
                  {s.done ? <Check size={14} /> : i + 1}
                </span>
                {s.label}
              </span>
              {active ? (
                s.action
              ) : s.done && i === 0 && address ? (
                <a className="-my-2 inline-flex items-center gap-1 py-2 text-xs underline underline-offset-4" href={explorerAddress(address)} target="_blank">
                  {t.onboarding.account(short(address))} <ExternalLink size={11} />
                </a>
              ) : s.done ? (
                <span className="text-xs">{t.onboarding.done}</span>
              ) : null}
            </li>
          );
        })}
      </ol>
      {current === 0 && <p className="mt-4 text-sm text-wall-muted">{t.onboarding.connectHelp}</p>}
    </section>
  );
}

const stepCls = "grid w-11 shrink-0 place-items-center rounded-xl border border-ink/20 text-lg hover:bg-ink/5";

export const DEMO_PERIOD_S = DEMO_OFFER.periodSecs;
const DURATIONS = [30, 60, 600, 86_400, 604_800, 2_592_000];

export function OfferForm() {
  const t = useT();
  const { address, connect } = useWallet();
  const { side } = useCase();
  const spot = useSpot();
  const cfg = useConfig();
  const pacts = usePacts();
  const acc = useAccount(address);
  const now = useNow();
  const [kInput, setK] = useState<string | null>(null);
  const [notional, setNotional] = useState(1000);
  const [periods, setPeriods] = useState(3);
  const [duration, setDuration] = useState(DEMO_MODE ? DEMO_PERIOD_S : 2_592_000);
  const [cover, setCover] = useState<CoverPct>(20);

  const k = kInput ?? (spot.data ? rate(spot.data.price).slice(0, 5) : "");

  const minPct = cfg.data ? cfg.data.min_collateral_bps / 100 : 10;
  const kNum = Number(k);
  const deposit = (pct: CoverPct) => collateralForMove(notional, periods, pct);
  const collateral = deposit(cover);
  const amt = collateral.toLocaleString(t.locale);
  const lacks = !!address && !!acc.data && collateral > acc.data.usdc;

  const open = (pacts.data ?? []).filter((p) => p.status.tag === "Open" && (now === 0 || Number(p.expires_at) > now));
  const better = (a: number, b: number) => (side === "BuyUsd" ? a > b : a < b);
  const rivals = open.filter((p) => p.maker_side.tag === side).map((p) => Number(p.rate) / 1e7);
  const ahead = rivals.filter((r) => better(r, kNum)).sort((a, b) => (better(a, b) ? -1 : 1));
  const takeable = open
    .filter((p) => p.maker_side.tag === otherSide(side) && p.maker !== address)
    .map((p) => Number(p.rate) / 1e7)
    .filter((r) => (side === "BuyUsd" ? r <= kNum : r >= kNum))
    .sort((a, b) => (side === "BuyUsd" ? a - b : b - a));
  const rank =
    kNum > 1
      ? takeable.length > 0
        ? t.offer.rankTake(takeable[0].toFixed(3))
        : ahead.length === 0
          ? t.offer.rankFirst
          : t.offer.rankBehind(ahead.length, ahead[0].toFixed(3))
      : null;

  const create = useTx(
    () =>
      call<bigint>(address!, IDS.separa, "create_offer", {
        maker: address,
        side: { tag: side, values: undefined },
        rate: toUnits(kNum),
        notional: toUnits(notional),
        periods,
        period_secs: BigInt(duration),
        collateral: toUnits(collateral),
      }),
    t.offer.ok,
  );

  const maxPeriods = cfg.data?.max_periods ?? 36;
  const whyNot =
    !(kNum > 1)
      ? t.offer.whyDisabled.rate
      : !(notional > 0) || notional % LOT_USD !== 0
        ? t.offer.whyDisabled.lots(LOT_USD)
        : !(periods >= 1 && periods <= maxPeriods)
          ? t.offer.whyDisabled.periods(maxPeriods)
          : collateral * 100 < notional * minPct
            ? t.offer.whyDisabled.min(minPct)
            : null;
  const valid = !whyNot && !lacks;
  const stepNotional = (d: number) => setNotional((n) => Math.max(LOT_USD, Math.round(n / LOT_USD) * LOT_USD + d));

  return (
    <Card title={t.offer.title} subtitle={t.offer.subtitle}>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.offer.rate} hint={spot.data ? t.offer.today(rate(spot.data.price)) : undefined}>
          <input id="offer-rate" className={inputCls} inputMode="decimal" value={k} onChange={(e) => setK(e.target.value)} />
        </Field>
        <div className="col-span-2 sm:col-span-1">
          <Field label={t.offer.notional} hint={t.offer.lots(LOT_USD)}>
            <div className="flex items-stretch gap-1">
              <button type="button" aria-label={`− ${LOT_USD}`} className={stepCls} onClick={() => stepNotional(-LOT_USD)}>
                −
              </button>
              <input
                id="offer-notional"
                className={clsx(inputCls, "min-w-0 text-center")}
                type="number"
                inputMode="numeric"
                min={LOT_USD}
                step={LOT_USD}
                value={notional}
                onChange={(e) => setNotional(Number(e.target.value))}
              />
              <button type="button" aria-label={`+ ${LOT_USD}`} className={stepCls} onClick={() => stepNotional(LOT_USD)}>
                +
              </button>
            </div>
          </Field>
        </div>
        <Field label={t.offer.periods}>
          <input
            id="offer-periods"
            className={inputCls}
            type="number"
            min={1}
            max={cfg.data?.max_periods ?? 36}
            value={periods}
            onChange={(e) => setPeriods(Number(e.target.value))}
          />
        </Field>
        <Field label={t.offer.duration}>
          <select id="offer-duration" className={inputCls} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {DURATIONS.map((secs) => (
              <option key={secs} value={secs}>
                {t.offer.durations[secs]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {rank && <p className="mt-3 rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent-deep">{rank}</p>}

      <div className="mt-5">
        <p className="text-sm font-semibold">{t.offer.coverQuestion}</p>
        <div role="group" aria-label={t.offer.coverQuestion} className="mt-2 grid gap-2">
          {COVER_LEVELS.map((pct) => {
            const on = cover === pct;
            const r = rangeForMove(kNum, pct);
            return (
              <button
                key={pct}
                type="button"
                aria-pressed={on}
                onClick={() => setCover(pct)}
                className={clsx(
                  "rounded-xl px-4 py-3 text-left transition active:scale-[0.99]",
                  on ? "bg-ink text-sand" : "bg-sand text-ink hover:bg-surface",
                )}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-title text-lg leading-tight">{t.offer.coverName[pct]}</span>
                  <span className="text-sm font-semibold tabular-nums">
                    {t.offer.coverDeposit(deposit(pct).toLocaleString(t.locale))}
                  </span>
                </span>
                <span className={clsx("mt-0.5 block text-sm tabular-nums", on ? "text-wall-muted" : "text-muted")}>
                  {kNum > 1 ? t.offer.coverRange(r.lo.toFixed(2), r.hi.toFixed(2)) : t.offer.invalidRate}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-sm">{t.offer.maxLoss(amt)}</p>
        <details className="mt-1 text-sm text-muted">
          <summary className="-my-2 cursor-pointer py-2 underline underline-offset-4">{t.offer.coverageEndQ}</summary>
          <p className="mt-1">{t.offer.coverageEnd}</p>
        </details>
        {lacks && (
          <p className="mt-2 rounded-xl bg-loss/10 px-3 py-2 text-sm text-loss" role="alert">
            {t.offer.notEnough(amt, acc.data!.usdc.toLocaleString(t.locale, { maximumFractionDigits: 2 }))}
          </p>
        )}
      </div>

      <div className="mt-4">
        <Scenarios k={kNum} notional={notional} periods={periods} side={side} />
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold">{t.offer.summaryTitle}</p>
        <dl className="mt-2 grid gap-1.5 text-sm">
          <SummaryRow k={t.offer.sPayments} v={t.offer.sPaymentsV(periods, t.offer.durations[duration])} />
          <SummaryRow k={t.offer.sStart} v={t.offer.sStartV} />
          <SummaryRow k={t.offer.sCancel} v={t.offer.sCancelV} />
        </dl>
      </div>

      <Button
        className="mt-5 w-full"
        disabled={!!address && (!valid || create.isPending)}
        onClick={() => (address ? create.mutate(undefined) : void connect())}
      >
        {address ? t.offer.publish(amt) : t.offer.connectFirst}
      </Button>
      {address && whyNot && (
        <p className="mt-2 text-sm text-loss" role="status">
          {whyNot}
        </p>
      )}
    </Card>
  );
}

function SummaryRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-muted">{k}</dt>
      <dd className="min-w-0 text-right font-medium tabular-nums">{v}</dd>
    </div>
  );
}

export function DemoPanel() {
  const t = useT();
  const { address } = useWallet();
  const pacts = usePacts();
  const [busy, setBusy] = useState(false);
  const { step, nextAt } = useScript();
  const now = useNow();

  const set = async (r: number | null) => {
    setBusy(true);
    const id = toast.loading(r === null ? t.demo.backToReal : t.demo.forcing(r));
    const res = await postDemoPrice(r).catch((e: Error) => ({ ok: false as const, body: { error: e.message } }));
    if (res.ok) toast.success(r === null ? t.demo.okReal : t.demo.okForced(r), { id });
    else toast.error(apiMessage(res.body as { code?: string; error?: string } | null, t), { id });
    setBusy(false);
  };

  const play = () => {
    // Con un acuerdo de demo recién empezado, cada precio cae a mitad de su periodo: los montos salen exactos.
    const start = scriptStartFor(pacts.data ?? [], address, Math.floor(Date.now() / 1000));
    playScript((i, r) => toast.message(t.demo.scriptToast(i + 1, SCRIPT.length, r.toFixed(2))), {
      start,
      resetAfter: start !== undefined,
    });
  };
  const stop = stopScript;

  if (!DEMO_MODE) return null;
  const left = step !== null && nextAt > 0 && now > 0 ? Math.max(0, nextAt - now) : null;

  return (
    <details className="group rounded-2xl bg-surface/60 p-5 sm:p-6">
      <summary className="flex cursor-pointer list-none items-baseline justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="font-title text-xl leading-tight">{t.demo.title}</span>
          <span className="mt-1 block text-sm text-muted">{t.demo.subtitle}</span>
        </span>
        <ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-4 rounded-xl bg-paper p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm">
            <div className="font-semibold">{t.demo.script}</div>
            <div className="text-xs text-muted tabular-nums">
              {SCRIPT.map((r, i) => (
                <span key={i} className={step === i ? "font-semibold text-accent" : undefined}>
                  {i > 0 && " → "}
                  {r.toFixed(2)}
                </span>
              ))}{" "}
              · {t.demo.perMinute}
            </div>
          </div>
          {step === null ? (
            <Button disabled={busy} onClick={play}>
              <Play size={14} /> {t.demo.play}
            </Button>
          ) : (
            <Button variant="ghost" onClick={stop}>
              <Square size={14} /> {t.demo.stop}
            </Button>
          )}
        </div>
        {step !== null && (
          <p className="mt-2 text-xs text-muted tabular-nums">
            {t.demo.step(step + 1, SCRIPT.length)}
            {left !== null ? t.demo.nextIn(left) : t.demo.last}. {t.demo.keepOpen}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {[3.3, 3.4, 3.6, 3.7, 4.0, 5.0].map((r) => (
          <Button key={r} variant="ghost" disabled={busy} onClick={() => set(r)}>
            S/ {r.toFixed(2)}
          </Button>
        ))}
        <Button
          disabled={busy}
          onClick={() => {
            stop();
            void set(null);
          }}
        >
          {t.demo.real}
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted">{t.demo.tip}</p>
    </details>
  );
}

export { usd };
