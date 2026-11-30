import { CONTRACTS, TESTNET, client, keeperKeypair, ledgerTime, log } from "./config";
import { friendbot } from "./onboarding";
import { repeatEvery } from "./loop";
import { listPacts, nextFixing } from "./pacts";

const INTERVAL_S = Number(process.env.KEEPER_INTERVAL_S ?? 15);

async function settleDuePacts() {
  const separa = await client(CONTRACTS.separa, TESTNET, keeperKeypair());
  const now = BigInt(await ledgerTime(TESTNET));
  const pacts = await listPacts(separa);

  for (const offer of pacts.filter((p) => p.status.tag === "Open" && p.expires_at <= now)) {
    try {
      await (await separa.expire_offer({ id: offer.id })).signAndSend();
      log("keeper", `oferta #${offer.id} vencida: garantía devuelta`);
    } catch (e) {
      log("keeper", `oferta #${offer.id}: no se pudo cerrar →`, (e as Error).message.split("\n")[0]);
    }
  }

  const due = pacts.filter((p) => p.status.tag === "Active" && nextFixing(p) <= now);

  for (const pact of due) {
    try {
      const res = await (await separa.settle({ id: pact.id })).signAndSend();
      log("keeper", `pacto #${pact.id}: ${res.result} periodo(s) liquidado(s)`);
    } catch (e) {
      log("keeper", `pacto #${pact.id}: no se pudo liquidar →`, (e as Error).message.split("\n")[0]);
    }
  }
}

export async function runKeeper() {
  const keeper = keeperKeypair();
  await friendbot(keeper.publicKey());
  log("keeper", `cuenta ${keeper.publicKey()}`);
  return repeatEvery("keeper", INTERVAL_S, settleDuePacts);
}

if (import.meta.main) await runKeeper();
