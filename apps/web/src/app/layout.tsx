import type { Metadata } from "next";
import { Barlow, Barlow_Condensed, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const display = Barlow_Condensed({ weight: "600", subsets: ["latin"], variable: "--font-display" });
const text = Barlow({ subsets: ["latin"], variable: "--font-text", weight: ["400", "500", "600"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Separa · separa tu dólar de hoy",
  description: "Fija hoy el tipo de cambio que vas a usar los próximos meses, con otra persona que necesita lo contrario.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${text.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
