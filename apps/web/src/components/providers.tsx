"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Fingerprint, KeyRound, Wallet as WalletIcon } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { type AddressKind, addressKind } from "@/lib/address";
import { LangProvider, useT } from "@/lib/i18n";
import { connectPasskey, createPasskeyWallet, disconnectPasskey } from "@/lib/passkey";
import { humanError } from "@/lib/stellar";
import { connectWallet, currentWalletAddress, disconnectWallet } from "@/lib/wallets";
import { Button, Spinner } from "./ui";

type Wallet = {
  address: string | null;
  kind: AddressKind | null;
  /** true mientras se recupera la sesión recordada: aún no se sabe si hay cuenta. */
  restoring: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
};
const WalletCtx = createContext<Wallet>({
  address: null,
  kind: null,
  restoring: false,
  connect: async () => {},
  disconnect: () => {},
});
export const useWallet = () => useContext(WalletCtx);

const REMEMBER = "separa:connected";
const remembered = (): AddressKind | null => {
  try {
    const v = localStorage.getItem(REMEMBER);
    return v === "contract" ? "contract" : v === "classic" || v === "1" ? "classic" : null;
  } catch {
    return null;
  }
};
const remember = (kind: AddressKind | null) => {
  try {
    if (kind) localStorage.setItem(REMEMBER, kind);
    else localStorage.removeItem(REMEMBER);
  } catch {}
};

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LangProvider>
      <Inner>{children}</Inner>
    </LangProvider>
  );
}

function Inner({ children }: { children: React.ReactNode }) {
  const [qc] = useState(
    () => new QueryClient({ defaultOptions: { queries: { refetchInterval: 8_000, retry: 1 } } }),
  );
  const [address, setAddress] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [asking, setAsking] = useState(false);
  const kind = addressKind(address);

  useEffect(() => {
    let alive = true;
    const was = remembered();
    const restore =
      was === "contract" ? connectPasskey(false) : was === "classic" ? currentWalletAddress() : Promise.resolve(null);
    restore
      .then((a) => alive && a && setAddress(a))
      .catch(() => {})
      .finally(() => alive && setRestoring(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (kind !== "classic") return;
    const id = setInterval(async () => {
      const a = await currentWalletAddress();
      if (a && a !== address) setAddress(a);
    }, 3_000);
    return () => clearInterval(id);
  }, [address, kind]);

  const connect = useCallback(async () => setAsking(true), []);

  const enter = useCallback((a: string) => {
    setAddress(a);
    remember(addressKind(a));
    setAsking(false);
  }, []);

  const disconnect = useCallback(() => {
    void (kind === "contract" ? disconnectPasskey() : disconnectWallet());
    setAddress(null);
    remember(null);
  }, [kind]);

  return (
    <QueryClientProvider client={qc}>
      <WalletCtx.Provider value={{ address, kind, restoring, connect, disconnect }}>
        {children}
        {asking && <ConnectDialog onEnter={enter} onClose={() => setAsking(false)} />}
        <Toaster richColors position="top-center" />
      </WalletCtx.Provider>
    </QueryClientProvider>
  );
}

type Way = "create" | "login" | "wallet";

function ConnectDialog({ onEnter, onClose }: { onEnter: (address: string) => void; onClose: () => void }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState<Way | null>(null);
  const handoff = useRef(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const go = async (way: Way) => {
    setBusy(way);
    try {
      if (way === "wallet") {
        handoff.current = true;
        ref.current?.close();
        const a = await connectWallet();
        if (a) onEnter(a);
        else onClose();
        return;
      }
      const a = way === "create" ? await createPasskeyWallet(t.connect.passkeyName(new Date())) : await connectPasskey(true);
      if (a) onEnter(a);
      else toast.error(t.connect.noAccount);
    } catch (e) {
      toast.error(humanError(e, t));
      if (way === "wallet") onClose();
    } finally {
      setBusy(null);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="connect-title"
      onClose={() => !handoff.current && onClose()}
      onCancel={(e) => busy && e.preventDefault()}
      onClick={(e) => e.target === ref.current && !busy && ref.current.close()}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-paper p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="p-6">
        <h2 id="connect-title" className="font-title text-2xl leading-tight">
          {t.connect.title}
        </h2>
        <p className="mt-1 text-sm text-muted">{t.connect.subtitle}</p>

        {busy === "create" || busy === "login" ? (
          <div role="status" aria-live="polite" className="mt-6 flex items-start gap-3 rounded-xl bg-sand p-4">
            <Spinner size={22} className="mt-0.5 text-accent" />
            <div>
              <p className="font-semibold">{busy === "create" ? t.connect.creating : t.connect.entering}</p>
              <p className="mt-1 text-sm text-muted">{busy === "create" ? t.connect.creatingHint : t.connect.enteringHint}</p>
            </div>
          </div>
        ) : (
          <>
            <Button className="mt-5 w-full" disabled={!!busy} onClick={() => void go("create")}>
              <Fingerprint size={16} /> {t.connect.create}
            </Button>
            <p className="mt-2 text-xs text-muted">{t.connect.createHint}</p>

            <div className="mt-5 grid gap-2 border-t border-ink/10 pt-5">
              <Button variant="ghost" className="w-full" disabled={!!busy} onClick={() => void go("login")}>
                <KeyRound size={16} /> {t.connect.login}
              </Button>
              <Button variant="ghost" className="w-full" loading={busy === "wallet"} disabled={!!busy} onClick={() => void go("wallet")}>
                {busy !== "wallet" && <WalletIcon size={16} />} {t.connect.wallet}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">{t.connect.walletHint}</p>
          </>
        )}
      </div>
    </dialog>
  );
}
