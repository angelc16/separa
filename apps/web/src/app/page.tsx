import type { Metadata } from "next";
import { LandingBody } from "@/components/landing/body";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  title: "Separa · separa hoy el dólar de los próximos meses",
};

export default function Landing() {
  return <LandingBody />;
}
