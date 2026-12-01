import type { Metadata } from "next";
import { Suspense } from "react";
import { OfferPage } from "@/components/offer-page";
import { cachedOfferSummary } from "@/lib/public-read";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const s = await cachedOfferSummary(id);
  if (!s) return { title: "Oferta · Separa" };
  return { title: s.title, description: s.description, openGraph: { title: s.title, description: s.description, siteName: "Separa" } };
}

async function Offer({ params }: Props) {
  const { id } = await params;
  return <OfferPage idParam={id} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-sand" />}>
      <Offer params={params} />
    </Suspense>
  );
}
