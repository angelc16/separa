/** Comisión simulada del socio de pago al pasar USDC a soles. */
export const PAYOUT_FEE = 0.01;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Cuántos soles llegarían a Yape/Plin por `usd` USDC al precio de hoy, menos la comisión. */
export function payoutQuote(usd: number, rate: number) {
  const gross = usd * rate;
  const fee = round2(gross * PAYOUT_FEE);
  return { pen: round2(gross - fee), fee, rate };
}

/** Todo el saldo, truncado a centavos para nunca pedir más de lo que hay. */
export const maxPayout = (balance: number) => Math.floor(balance * 100) / 100;

/** Por qué el monto no sirve: vacío/no positivo, o más que el saldo. `null` si está bien. */
export function amountIssue(amount: number, balance: number): "empty" | "overBalance" | null {
  if (!(amount > 0)) return "empty";
  return amount > balance ? "overBalance" : null;
}

const digits = (phone: string) => phone.replace(/\s+/g, "");

/** Celular peruano: 9 dígitos que empiezan en 9. */
export const validPhone = (phone: string) => /^9\d{8}$/.test(digits(phone));

export const maskPhone = (phone: string) => {
  const d = digits(phone);
  return `${d[0]}•• ••• ${d.slice(-3)}`;
};

/** Un retiro visto en la red: transferencia de USDC de la cuenta al socio de pago. */
export type ChainPayout = { amount: bigint; at: string; tx: string };
/** Lo que solo sabe este navegador: a qué app y número fue. `amount` en unidades de USDC (7 decimales). */
export type LocalPayout = { at: number; amount: string; pen: number; app: string; phone: string };
export type PayoutRow = { at: string; usdc: number; tx: string; pen?: number; app?: string; phone?: string };

const MATCH_WINDOW_MS = 15 * 60_000;

/** Une cada retiro de la red con su detalle local (mismo monto, ±15 min). Más reciente primero. */
export function mergePayouts(chain: ChainPayout[], local: LocalPayout[]): PayoutRow[] {
  const free = [...local];
  return [...chain]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .map((c) => {
      const row: PayoutRow = { at: c.at, usdc: Number(c.amount) / 1e7, tx: c.tx };
      const i = free.findIndex((l) => l.amount === String(c.amount) && Math.abs(l.at - Date.parse(c.at)) <= MATCH_WINDOW_MS);
      if (i === -1) return row;
      const [l] = free.splice(i, 1);
      return { ...row, pen: l.pen, app: l.app, phone: l.phone };
    });
}
