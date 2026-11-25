export function LogoMark({ size = 28, tone = "light" }: { size?: number; tone?: "light" | "dark" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <path fill="#2747c9" d="M8 14h21v38H8V35.5l3.5-3.5L8 28.5Z" />
      <path fill={tone === "dark" ? "#f2f0ea" : "#15171a"} d="M35 10h21v16.5L52.5 30l3.5 3.5V48H35Z" />
    </svg>
  );
}

export function Logo({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-title text-2xl tracking-tight ${className}`}>
      <LogoMark tone={tone} />
      Separa
    </span>
  );
}
