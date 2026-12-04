import { LoaderCircle } from "lucide-react";
import { clsx } from "./clsx";

export function Card({ title, subtitle, children, className, actions }: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}) {
  return (
    <section className={clsx("rounded-2xl border border-ink/10 bg-paper p-5 sm:p-6", className)}>
      {(title || actions) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-title text-xl leading-tight tracking-tight">{title}</h2>}
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  return <LoaderCircle size={size} aria-hidden className={clsx("shrink-0 animate-spin", className)} />;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  loading = false,
  disabled,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger" | "light";
  size?: "md" | "sm";
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100",
        size === "md" ? "min-h-11 px-5 py-2" : "min-h-9 px-4 py-1.5",
        variant === "primary" && "bg-accent text-white hover:bg-accent-deep",
        variant === "ghost" && "border border-ink/25 hover:border-ink/50 hover:bg-ink/5",
        variant === "danger" && "border border-loss/40 text-loss hover:bg-loss/5",
        variant === "light" && "bg-wall-ink text-wall hover:bg-white",
        loading && "disabled:opacity-80",
        className,
      )}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "min-h-11 w-full rounded-xl border border-ink/20 bg-white/60 px-3 py-2 text-base tabular-nums outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export function Badge({ tone = "zinc", children }: { tone?: "zinc" | "emerald" | "amber" | "red" | "sky"; children: React.ReactNode }) {
  const tones = {
    zinc: "bg-ink/8 text-ink",
    emerald: "bg-good/12 text-good",
    amber: "bg-amber-700/15 text-amber-900",
    red: "bg-loss/12 text-loss",
    sky: "bg-wall text-wall-ink",
  };
  return <span className={clsx("whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export const short = (a?: string | null) => (a ? `${a.slice(0, 4)}…${a.slice(-4)}` : "—");
