"use client";

import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { IDS, PEN } from "./config";
import { apiMessage, useT } from "./i18n";
import { type Config, type Pact, myCollateral, mySide, payoutFor } from "./separa";
import { type Settlement, accountInfo, humanError, pactHistory, read } from "./stellar";

export function useSpot() {
  return useQuery({
    queryKey: ["spot"],
    queryFn: async () => {
      const [price, ts] = await read<[bigint, bigint]>(IDS.separa, "spot");
      return { price, ts: Number(ts) };
    },
  });
}

/** Precio de demo activo en el oráculo de testnet (modo presentador), o null si rige el precio real. */
export function useDemoOverride() {
  return useQuery({
    queryKey: ["override"],
    queryFn: async () => (await read<bigint | undefined>(IDS.oracle, "get_override", { asset: PEN })) ?? null,
  });
}

export function useConfig() {
  return useQuery({
    queryKey: ["config"],
    queryFn: () => read<Config>(IDS.separa, "config"),
    refetchInterval: false,
    staleTime: Infinity,
  });
}

export function usePacts() {
  return useQuery({
    queryKey: ["pacts"],
    queryFn: async () => {
      const total = Number(await read<bigint>(IDS.separa, "count"));
      const out: Pact[] = [];
      for (let from = 0; from < total; from += 50) {
        out.push(...(await read<Pact[]>(IDS.separa, "list", { from: BigInt(from), limit: 50 })));
      }
      return out.reverse();
    },
  });
}

export const historyQuery = (p: Pact) => ({
  queryKey: ["history", String(p.id), p.settled],
  queryFn: () => pactHistory(p.id, Number(p.start)),
  enabled: p.settled > 0,
  refetchInterval: false as const,
  staleTime: Infinity,
});

export function usePactHistory(p: Pact) {
  return useQuery(historyQuery(p));
}

export function pactResult(p: Pact, me: string, hist: Settlement[] | null | undefined): bigint | null {
  const side = mySide(p, me);
  if (!side || p.settled === 0) return p.status.tag === "Active" || p.status.tag === "Finished" ? 0n : null;
  if (p.status.tag === "Active") return myCollateral(p, me) - p.collateral;
  if (!hist) return null;
  return hist.reduce((acc, h) => acc + payoutFor(h.payout, side), 0n);
}

export function useTotalResult(pacts: Pact[], me: string | null) {
  const hists = useQueries({ queries: pacts.map(historyQuery) });
  if (!me) return { total: 0n, unknown: 0 };
  let total = 0n;
  let unknown = 0;
  pacts.forEach((p, i) => {
    const r = pactResult(p, me, hists[i]?.data);
    if (r === null) {
      if (p.status.tag === "Finished") unknown++;
    } else total += r;
  });
  return { total, unknown };
}

export function useAccount(address: string | null) {
  return useQuery({
    queryKey: ["account", address],
    queryFn: () => accountInfo(address!),
    enabled: !!address,
  });
}

export function useTx<A>(fn: (a: A) => Promise<unknown>, ok: string) {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: async (a: A) => {
      const id = toast.loading(t.tx.sending);
      try {
        const r = await fn(a);
        toast.success(ok, { id });
        return r;
      } catch (e) {
        toast.error(humanError(e, t), { id });
        throw e;
      }
    },
    onSettled: () => qc.invalidateQueries(),
  });
}

export function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Math.floor(Date.now() / 1000));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return now;
}

/** USDC de prueba desde el faucet del servidor (mismo flujo que el onboarding). */
export function useFaucet(address: string | null) {
  const t = useT();
  return useTx(async () => {
    const r = await fetch("/api/faucet", { method: "POST", body: JSON.stringify({ address }) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(apiMessage(j, t));
  }, t.onboarding.okUsdc);
}
