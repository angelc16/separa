import { CONTRACTS, TESTNET, client, keeperKeypair, ledgerTime, log } from "./config";
import { friendbot } from "./onboarding";
import { isStuck } from "./keeper-policy";
import { repeatEvery } from "./loop";
import { listPacts, nextFixing } from "./pacts";

const INTERVAL_S = Number(process.env.KEEPER_INTERVAL_S ?? 15);

/** Pactos sin precio en su fecha de pago: ya no se pueden liquidar y no se reintentan (keeper-policy.ts). */
const stuck = new Set<bigint>();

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

  const due = pacts.filter((p) => p.status.tag === "Active" && nextFixing(p) <= now && !stuck.has(p.id));
  let maxStalenessS: number | undefined;

  for (const pact of due) {
    try {
      const res = await (await separa.settle({ id: pact.id })).signAndSend();
      log("keeper", `pacto #${pact.id}: ${res.result} periodo(s) liquidado(s)`);
    } catch (e) {
      const message = (e as Error).message.split("\n")[0];
      maxStalenessS ??= Number((await separa.config()).result.max_staleness);
      if (isStuck({ message, fixing: Number(nextFixing(pact)), now: Number(now), maxStalenessS })) {
        stuck.add(pact.id);
        log("keeper", `pacto #${pact.id}: sin precio del oráculo en su fecha de pago, no se puede liquidar; no se reintenta`);
      } else {
        log("keeper", `pacto #${pact.id}: no se pudo liquidar →`, message);
      }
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
