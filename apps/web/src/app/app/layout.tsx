import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Separa · demo",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-sand text-ink">{children}</div>;
}
