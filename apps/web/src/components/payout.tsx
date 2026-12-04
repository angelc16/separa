"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { IDS, explorer, explorerAddress } from "@/lib/config";
import { useAccount, useSpot } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import {
  type LocalPayout,
  type PayoutRow,
  amountIssue,
  maskPhone,
  maxPayout,
  mergePayouts,
  payoutQuote,
  validPhone,
} from "@/lib/payout";
import { toUnits } from "@/lib/separa";
import { call, humanError, payoutEvents } from "@/lib/stellar";
import { clsx } from "./clsx";
import { useWallet } from "./providers";
import { Button, Field, inputCls } from "./ui";

const APPS = ["Yape", "Plin"] as const;
type App = (typeof APPS)[number];
/** Color de cada app para reconocerla sin usar su logo (el depósito es simulado). */
const BRAND: Record<App, string> = { Yape: "#742384", Plin: "#00b2a9" };

function usePayoutPartner(enabled: boolean) {
  return useQuery({
    queryKey: ["payout-partner"],
    queryFn: async () => {
      const r = await fetch("/api/payout");
      if (!r.ok) throw new Error("SERVER_MISCONFIGURED");
      return ((await r.json()) as { address: string }).address;
    },
    enabled,
    refetchInterval: false,
    staleTime: Infinity,
  });
}

/** "Pasar a soles": cobro simulado en Yape o Plin. Solo aparece si hay USDC para pasar. */
export function PayoutButton() {
  const t = useT();
  const { address } = useWallet();
  const acc = useAccount(address);
  const [open, setOpen] = useState(false);
  if (!address || (acc.data?.usdc ?? 0) < 1) return null;
  return (
    <>
      <Button variant="ghost" size="sm" className="mt-2 whitespace-nowrap" onClick={() => setOpen(true)}>
        <Banknote size={14} /> {t.payout.button}
      </Button>
      {open && <PayoutSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function PayoutSheet({ onClose }: { onClose: () => void }) {
  const t = useT();
  const qc = useQueryClient();
  const { address } = useWallet();
  const acc = useAccount(address);
  const spot = useSpot();
  const partner = usePayoutPartner(true);
  const ref = useRef<HTMLDialogElement>(null);
  const balance = acc.data?.usdc ?? 0;
  const [app, setApp] = useState<App>("Yape");
  const [phone, setPhone] = useState("");
  const [amountInput, setAmount] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ pen: number; app: App; phone: string } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const max = maxPayout(balance);
  const amount = amountInput === null ? Math.min(max, 100) : Number(amountInput);
  const rate = spot.data ? Number(spot.data.price) / 1e7 : 0;
  const quote = payoutQuote(amount > 0 ? amount : 0, rate);
  const phoneOk = validPhone(phone);
  const issue = amountIssue(amount, balance);
  const amountOk = issue === null;
  const fmt = (n: number) => n.toLocaleString(t.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const send = async () => {
    if (!address || !partner.data) return;
    setBusy(true);
    try {
      await call(address, IDS.usdc, "transfer", { from: address, to: partner.data, amount: toUnits(amount) });
      saveLocalPayout(address, { amount: String(toUnits(amount)), pen: quote.pen, app, phone: maskPhone(phone) });
      setDone({ pen: quote.pen, app, phone });
      await qc.invalidateQueries();
    } catch (e) {
      toast.error(humanError(e, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="payout-title"
      onClose={onClose}
      onCancel={(e) => busy && e.preventDefault()}
      onClick={(e) => e.target === ref.current && !busy && ref.current.close()}
      className="mx-auto mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-paper p-0 text-left text-ink backdrop:bg-ink/50 sm:m-auto sm:w-[min(28rem,calc(100vw-2rem))] sm:rounded-2xl"
    >
      <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 id="payout-title" className="font-title text-2xl leading-tight">
          {t.payout.title}
        </h2>
        <p className="mt-1 text-sm text-muted">{t.payout.subtitle}</p>

        {done ? (
          <div className="mt-5 space-y-3" role="status">
            <p className="rounded-xl bg-good/10 p-4 font-semibold text-good">
              {t.payout.done(fmt(done.pen), done.app, maskPhone(done.phone))}
            </p>
            <p className="text-sm text-muted">{t.payout.doneNote}</p>
            {address && (
              <a className="inline-flex items-center gap-1 text-sm underline underline-offset-4" href={explorerAddress(address)} target="_blank">
                {t.payout.seeAccount} <ExternalLink size={12} />
              </a>
            )}
            <Button className="w-full" onClick={() => ref.current?.close()}>
              {t.payout.close}
            </Button>
          </div>
        ) : (
          <>
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold">{t.payout.app}</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {APPS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={app === a}
                    disabled={busy}
                    onClick={() => setApp(a)}
                    className={clsx(
                      "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition",
                      app === a ? "border-ink bg-ink text-sand" : "border-ink/20 hover:border-ink/40",
                    )}
                  >
                    <span
                      aria-hidden
                      className={clsx("size-3 rounded-full", app === a && "ring-2 ring-sand")}
                      style={{ background: BRAND[a] }}
                    />
                    {a}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-4 grid gap-3">
              <Field label={t.payout.phone} hint={t.payout.phoneHint}>
                <input
                  className={inputCls}
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="987 654 321"
                  value={phone}
                  disabled={busy}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </Field>
              <div>
                <Field
                  label={t.payout.amount}
                  hint={
                    <span className="flex flex-wrap justify-between gap-x-3">
                      <button
                        type="button"
                        className="underline underline-offset-2 hover:text-ink"
                        disabled={busy}
                        onClick={() => setAmount(String(max))}
                      >
                        {t.payout.balance(fmt(balance))}
                      </button>
                      {amountOk && rate > 0 && <span className="tabular-nums">≈ S/ {fmt(quote.pen)}</span>}
                    </span>
                  }
                >
                  <div className="relative">
                    <input
                      className={clsx(inputCls, "pr-28", issue && "border-loss focus:border-loss focus:ring-loss/20")}
                      inputMode="decimal"
                      value={amountInput ?? String(amount)}
                      disabled={busy}
                      aria-invalid={!!issue}
                      aria-describedby={issue ? "payout-amount-error" : undefined}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                    <div className="absolute inset-y-0 right-2 flex items-center gap-2">
                      <span className="text-sm text-muted">USDC</span>
                      <button
                        type="button"
                        className="rounded-full bg-ink/5 px-2.5 py-1 text-xs font-semibold hover:bg-ink/10 disabled:opacity-45"
                        disabled={busy}
                        onClick={() => setAmount(String(max))}
                      >
                        {t.payout.max}
                      </button>
                    </div>
                  </div>
                </Field>
                {issue && amountInput !== "" && (
                  <p id="payout-amount-error" className="mt-1 text-sm text-loss">
                    {issue === "overBalance" ? t.payout.amountOver(fmt(balance)) : t.payout.amountEmpty}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-1.5 rounded-xl bg-sand p-4 text-sm tabular-nums" aria-live="polite">
              <p>{t.payout.rate(rate ? rate.toFixed(3) : "…")}</p>
              <p className="text-muted">{t.payout.fee(fmt(quote.fee))}</p>
              <p className="border-t border-ink/10 pt-2 text-base font-semibold">{t.payout.youGet(app, fmt(quote.pen))}</p>
            </div>

            {phone && !phoneOk && <p className="mt-2 text-sm text-loss">{t.payout.invalidPhone}</p>}

            <div className="mt-5 grid grid-cols-[auto_1fr] gap-2">
              <Button variant="ghost" disabled={busy} onClick={() => ref.current?.close()}>
                {t.payout.cancel}
              </Button>
              <Button loading={busy} disabled={busy || !phoneOk || !amountOk || !rate || !partner.data} onClick={() => void send()}>
                {busy ? t.payout.sending : t.payout.confirm(app)}
              </Button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

const localKey = (address: string) => `separa:payouts:${address}`;

function readLocalPayouts(address: string): LocalPayout[] {
  try {
    return JSON.parse(localStorage.getItem(localKey(address)) ?? "[]") as LocalPayout[];
  } catch {
    return [];
  }
}

function saveLocalPayout(address: string, p: Omit<LocalPayout, "at">) {
  try {
    const row: LocalPayout = { ...p, at: Date.now() };
    localStorage.setItem(localKey(address), JSON.stringify([...readLocalPayouts(address), row].slice(-50)));
  } catch {
    // Sin almacenamiento local: el retiro igual se ve desde la red, solo sin app ni número.
  }
}

/** Retiros a soles de los últimos días, desde la red, con app y número si este navegador los guardó. */
export function usePayoutRows() {
  const { address } = useWallet();
  const partner = usePayoutPartner(!!address);
  return useQuery({
    queryKey: ["payouts", address, partner.data],
    queryFn: async () => mergePayouts(await payoutEvents(address!, partner.data!), readLocalPayouts(address!)),
    enabled: !!address && !!partner.data,
    refetchInterval: false,
  });
}

export function PayoutList({ rows, loading }: { rows?: PayoutRow[]; loading: boolean }) {
  const t = useT();
  const fmt = (n: number) => n.toLocaleString(t.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const when = (at: string) =>
    new Date(at).toLocaleString(t.locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <section aria-labelledby="payouts-title">
      <h3 id="payouts-title" className="text-base font-semibold">
        {t.payout.history}
      </h3>
      <p className="text-xs text-muted">{t.payout.historyNote}</p>
      {!rows || rows.length === 0 ? (
        <p className="mt-3 rounded-lg bg-sand px-4 py-3 text-sm text-muted">{loading ? t.payout.historyLoading : t.payout.historyEmpty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.tx} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-lg bg-sand px-4 py-3 tabular-nums">
              <span>
                <span className="text-sm text-muted">{when(r.at)} · </span>
                <b>{fmt(r.usdc)} USDC</b>
                {" → "}
                {r.pen !== undefined && <b>S/ {fmt(r.pen)} </b>}
                <span className="text-sm text-muted">{t.payout.historyTo(r.app ? `${r.app} ${r.phone}` : t.payout.historyAnyApp)}</span>
              </span>
              <a className="inline-flex items-center gap-1 text-xs text-muted underline" href={explorer("tx", r.tx)} target="_blank">
                {t.payout.seeTx} <ExternalLink size={11} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
