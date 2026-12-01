/** Comisión simulada del socio de pago al pasar USDC a soles. */
export const PAYOUT_FEE = 0.01;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Cuántos soles llegarían a Yape/Plin por `usd` USDC al precio de hoy, menos la comisión. */
export function payoutQuote(usd: number, rate: number) {
  const gross = usd * rate;
  const fee = round2(gross * PAYOUT_FEE);
  return { pen: round2(gross - fee), fee, rate };
}

const digits = (phone: string) => phone.replace(/\s+/g, "");

/** Celular peruano: 9 dígitos que empiezan en 9. */
export const validPhone = (phone: string) => /^9\d{8}$/.test(digits(phone));

export const maskPhone = (phone: string) => {
  const d = digits(phone);
  return `${d[0]}•• ••• ${d.slice(-3)}`;
};
