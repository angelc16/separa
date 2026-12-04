/** Cifras del video calculadas con las mismas fórmulas del contrato y del formulario (doc 05). */

const round2 = (n: number) => Math.round(n * 100) / 100 || 0;

/**
 * Pago de una fecha visto desde quien VENDE dólares a `rate` (PEN por USD):
 * positivo = recibe (el dólar bajó), negativo = paga (el dólar subió). Quien compra ve el signo opuesto.
 */
export const sellerPayout = (notional: number, rate: number, price: number) =>
  round2(notional * (rate / price - 1));

/** USDC → soles al precio del día. */
export const toSoles = (usd: number, price: number) => round2(usd * price);

/** Garantía por lado: monto × pagos × (1/(1−X) − 1), redondeada hacia arriba al dólar. */
export const collateral = (notional: number, periods: number, cover: number) =>
  Math.ceil(notional * periods * (1 / (1 - cover) - 1) - 1e-9);
