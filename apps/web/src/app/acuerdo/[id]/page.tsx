import type { Metadata } from "next";
import { Suspense } from "react";
import { AgreementPage } from "@/components/agreement";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Acuerdo #${id} · Separa`, description: "Acuerdo público de Separa en la red de prueba de Stellar." };
}

async function Agreement({ params }: Props) {
  const { id } = await params;
  return <AgreementPage idParam={id} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-sand" />}>
      <Agreement params={params} />
    </Suspense>
  );
}
