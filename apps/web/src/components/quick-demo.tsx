"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Fingerprint, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DEMO_MODE, IDS } from "@/lib/config";
import { DEMO_OFFER, demoOfferArgs } from "@/lib/demo";
import { SCRIPT, playScript } from "@/lib/demo-script";
import { usePacts } from "@/lib/hooks";
import { apiMessage, useT } from "@/lib/i18n";
import { type Pact, collateralForMove } from "@/lib/separa";
import { accountInfo, addUsdcTrustline, call, fundWithFriendbot, humanError, read } from "@/lib/stellar";
import { useCase } from "./case";
import { clsx } from "./clsx";
import { useWallet } from "./providers";
import { Button, Spinner } from "./ui";

const PHASES = ["account", "usdc", "offer", "match", "play"] as const;
type Phase = (typeof PHASES)[number];
type Run = { phase: Phase | "idle" | "done"; failed: boolean };

const NEEDED_USDC = collateralForMove(DEMO_OFFER.notional, DEMO_OFFER.periods, DEMO_OFFER.cover);

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", body: JSON.stringify(body) });
  const j = await res.json().catch(() => null);
  return { ok: res.ok, body: j as { code?: string; error?: string } | null };
}

/** Dirección de la contraparte de demo, para mostrarla con su nombre en "Mis acuerdos". */
export function useDemoTaker() {
  return useQuery({
    queryKey: ["demo-taker"],
    queryFn: async () => {
      const r = await fetch("/api/demo-taker");
      return r.ok ? ((await r.json()) as { address: string }).address : null;
    },
    enabled: DEMO_MODE,
    refetchInterval: false,
    staleTime: Infinity,
  });
}

export function QuickDemo() {
  const t = useT();
  const { address, kind, restoring, connect } = useWallet();
  const { side } = useCase();
  const pacts = usePacts();
  const qc = useQueryClient();
  const [run, setRun] = useState<Run>({ phase: "idle", failed: false });
  const [pactId, setPactId] = useState<bigint | null>(null);
  const waitingAccount = useRef(false);

  const go = async (addr: string) => {
    const step = (phase: Phase) => setRun({ phase, failed: false });
    try {
      step("usdc");
      const acc = await accountInfo(addr);
      if (kind === "classic") {
        if (!acc.exists) await fundWithFriendbot(addr);
        if (!acc.trustline) await addUsdcTrustline(addr);
      }
      if (acc.usdc < NEEDED_USDC) {
        const r = await postJson("/api/faucet", { address: addr });
        if (!r.ok) throw new Error(apiMessage(r.body, t));
      }

      step("offer");
      const id = await call<bigint>(addr, IDS.separa, "create_offer", demoOfferArgs(addr, side));

      step("match");
      const r = await postJson("/api/demo-taker", { id: String(id) });
      if (!r.ok) throw new Error(apiMessage(r.body, t));
      setPactId(id);
      await qc.invalidateQueries();

      step("play");
      const pact = await read<Pact>(IDS.separa, "get_pact", { id });
      playScript((i, p) => toast.message(t.demo.scriptToast(i + 1, SCRIPT.length, p.toFixed(2))), {
        start: Number(pact.start),
        resetAfter: true,
        onFail: (p) => toast.error(t.quick.priceFailed(p.toFixed(2))),
      });
      setRun({ phase: "done", failed: false });
    } catch (e) {
      toast.error(humanError(e, t));
      setRun((s) => ({ ...s, failed: true }));
    }
  };

  useEffect(() => {
    if (address && waitingAccount.current) {
      waitingAccount.current = false;
      void go(address);
    }
    // go depende de address, que es justo lo que dispara este efecto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  // Respaldo del keeper: mientras dura la demo, pide al servidor los pagos vencidos.
  const pact = (pacts.data ?? []).find((p) => p.id === pactId);
  const finished = pact?.status.tag === "Finished";
  useEffect(() => {
    if (pactId === null || finished) return;
    const id = setInterval(async () => {
      const r = await postJson("/api/demo-settle", { id: String(pactId) }).catch(() => null);
      if (r?.ok && (r.body as { hash?: string | null } | null)?.hash) void qc.invalidateQueries();
    }, 5_000);
    return () => clearInterval(id);
  }, [pactId, finished, qc]);

  const start = () => {
    if (address) return void go(address);
    waitingAccount.current = true;
    void connect();
  };

  if (!DEMO_MODE) return null;
  // Hasta saber si hay cuenta y si ya tiene acuerdos, no ofrecer el demo: evita el parpadeo al recargar.
  if (run.phase === "idle" && (restoring || (address && pacts.isLoading))) return null;
  const hasPacts = !!address && (pacts.data ?? []).some((p) => p.maker === address || p.taker === address);
  if (run.phase === "idle" && hasPacts) return null;

  const busy = run.phase !== "idle" && run.phase !== "done" && !run.failed;
  const current = run.phase === "done" ? PHASES.length : PHASES.indexOf(run.phase as Phase);
  const fixed = DEMO_OFFER.rate.toFixed(2);

  return (
    <section className="rounded-2xl bg-accent/10 p-5 sm:p-6" aria-labelledby="quick-title">
      <h2 id="quick-title" className="font-title text-2xl leading-tight">
        {t.quick.title}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.quick.subtitle}</p>

      {run.phase !== "idle" && (
        <ol className="mt-4 grid gap-2 text-sm" aria-live="polite">
          {PHASES.map((p, i) => {
            const done = i < current || (i === 0 && !!address && current > 0);
            const active = i === current;
            return (
              <li key={p} className={clsx("flex items-center gap-2", !done && !active && "text-muted")}>
                <span
                  className={clsx(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs",
                    done ? "bg-good text-white" : active && run.failed ? "bg-loss text-white" : "bg-ink/10",
                  )}
                >
                  {done ? <Check size={14} /> : active && !run.failed ? <Spinner size={14} /> : i + 1}
                </span>
                {p === "offer" ? t.quick.steps.offer(fixed) : t.quick.steps[p]}
              </li>
            );
          })}
        </ol>
      )}

      {run.phase === "done" ? (
        <p className="mt-4 text-sm font-medium">
          {finished ? t.quick.finished : `${t.quick.done} ${t.quick.running}`}
          {pactId !== null && (
            <>
              {" "}
              <Link className="underline underline-offset-4" href={`/acuerdo/${pactId}`} target="_blank">
                {t.quick.publicPage}
              </Link>
            </>
          )}
        </p>
      ) : (
        <Button className="mt-4 w-full sm:w-auto" loading={busy} disabled={busy} onClick={start}>
          {!busy &&
            (run.failed ? <RotateCcw size={14} /> : address ? <Play size={14} /> : <Fingerprint size={14} />)}{" "}
          {run.failed ? t.quick.retry : address ? t.quick.start : t.quick.startNoAccount}
        </Button>
      )}
      <p className="mt-3 text-xs text-muted">{t.quick.note}</p>
    </section>
  );
}
