import { CONTRACTS, TESTNET, adminKeypair, client, ledgerTime, log } from "./config";
import { repeatEvery } from "./loop";
import { listPacts, nextFixing } from "./pacts";

const INTERVAL_S = Number(process.env.KEEPER_INTERVAL_S ?? 15);

async function settleDuePacts() {
  const separa = await client(CONTRACTS.separa, TESTNET, adminKeypair());
  const now = BigInt(await ledgerTime(TESTNET));
  const due = (await listPacts(separa)).filter((p) => p.status.tag === "Active" && nextFixing(p) <= now);

  for (const pact of due) {
    try {
      const res = await (await separa.settle({ id: pact.id })).signAndSend();
      log("keeper", `pacto #${pact.id}: ${res.result} periodo(s) liquidado(s)`);
    } catch (e) {
      log("keeper", `pacto #${pact.id}: no se pudo liquidar →`, (e as Error).message.split("\n")[0]);
    }
  }
}

export const runKeeper = () => repeatEvery("keeper", INTERVAL_S, settleDuePacts);

if (import.meta.main) await runKeeper();
