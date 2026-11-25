import { CONTRACTS, TESTNET, client, type DynClient } from "./config";

export type Pact = {
  id: bigint;
  maker: string;
  status: { tag: "Open" | "Active" | "Finished" | "Cancelled" };
  start: bigint;
  period_secs: bigint;
  periods: number;
  settled: number;
  expires_at: bigint;
};

const PAGE_SIZE = 50;

export async function listPacts(separa?: DynClient): Promise<Pact[]> {
  const sep = separa ?? (await client(CONTRACTS.separa, TESTNET));
  const total = Number((await sep.count()).result as bigint);
  const pacts: Pact[] = [];
  for (let from = 0; from < total; from += PAGE_SIZE) {
    const page = await sep.list({ from: BigInt(from), limit: PAGE_SIZE });
    pacts.push(...(page.result as Pact[]));
  }
  return pacts;
}

export const nextFixing = (p: Pact) => p.start + BigInt(p.settled + 1) * p.period_secs;
