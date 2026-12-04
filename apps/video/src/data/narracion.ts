import type { SceneId } from "../lib/timeline.ts";

/**
 * Locución del storyboard v3. `say` es lo que lee la voz (números en palabras); `show`, el subtítulo
 * con cifras. Deben tener las mismas oraciones.
 */
export const NARRACION: Record<SceneId, { say: string; show: string }> = {
  E1: {
    say: "Ana cobra en dólares y gasta en soles. Hoy fija su dólar a tres setenta por seis meses. Si un mes baja a tres cuarenta y cinco, Separa le paga setenta y dos dólares: doscientos cincuenta soles, justo lo que perdió.",
    show: "Ana cobra en dólares y gasta en soles. Hoy fija su dólar a 3.70 por seis meses. Si un mes baja a 3.45, Separa le paga 72 dólares: 250 soles, justo lo que perdió.",
  },
  E2: { say: "Esto es Separa.", show: "Esto es Separa." },
  E3: {
    say: "En dos mil veinticinco, el dólar pasó de tres setenta y tres a tres treinta y siete soles. Las empresas se cubren con un fórward bancario. Las personas, no.",
    show: "En 2025, el dólar pasó de 3.73 a 3.37 soles. Las empresas se cubren con un forward bancario. Las personas, no.",
  },
  E4: {
    say: "Separa junta a quien cobra en dólares con quien tiene que pagar en dólares. Los dos dejan una garantía en u ese de ce y, en cada fecha, un contrato le paga la diferencia al que salió perdiendo.",
    show: "Separa junta a quien cobra en dólares con quien tiene que pagar en dólares. Los dos dejan una garantía en USDC y, en cada fecha, un contrato le paga la diferencia al que salió perdiendo.",
  },
  E5: {
    say: "Esto corre en vivo en la testnet de Stellar. Ana entra con su huella: no instala nada ni paga comisiones.",
    show: "Esto corre en vivo en la testnet de Stellar. Ana entra con su huella: no instala nada ni paga comisiones.",
  },
  E6: {
    say: "Vende mil dólares a tres setenta, en cinco pagos, con protección Normal: la cubre si el dólar se mueve hasta veinte por ciento. Ve cuánto recibiría o pagaría en cada caso, y su pérdida máxima la conoce desde hoy.",
    show: "Vende 1,000 dólares a 3.70, en cinco pagos, con protección Normal: la cubre si el dólar se mueve hasta 20%. Ve cuánto recibiría o pagaría en cada caso, y su pérdida máxima la conoce desde hoy.",
  },
  E7: {
    say: "Ana le manda el link a Luis, que ahorra para su cuota inicial. Él ve qué le tocaría si el dólar sube o baja, y acepta con su huella: su cuenta se crea en ese momento. Nace el pacto.",
    show: "Ana le manda el link a Luis, que ahorra para su cuota inicial. Él ve qué le tocaría si el dólar sube o baja, y acepta con su huella: su cuenta se crea en ese momento. Nace el pacto.",
  },
  E8: {
    say: "En la demo, cada pago dura treinta segundos y el dólar sigue un guion. En cada fecha, el contrato paga la diferencia en u ese de ce. Cualquiera puede revisar el acuerdo, pago por pago, en la red.",
    show: "En la demo, cada pago dura 30 segundos y el dólar sigue un guion. En cada fecha, el contrato paga la diferencia en USDC. Cualquiera puede revisar el acuerdo, pago por pago, en la red.",
  },
  E9: {
    say: "Sumando lo que recibe o paga, cada mes a Ana le queda su tres setenta. Y lo que recibe lo puede pasar a soles: aquí, a Plin, de forma simulada.",
    show: "Sumando lo que recibe o paga, cada mes a Ana le queda su 3.70. Y lo que recibe lo puede pasar a soles: aquí, a Plin, de forma simulada.",
  },
  E10: {
    say: "Por dentro: un contrato Soroban con garantías en u ese de ce, el precio de Reflector y cuentas con huella. Las comisiones las paga Separa, y cada pago usa el último precio antes de su fecha.",
    show: "Por dentro: un contrato Soroban con garantías en USDC, el precio de Reflector y cuentas con huella. Las comisiones las paga Separa, y cada pago usa el último precio antes de su fecha.",
  },
  E11: {
    say: "Lo que falta: un socio de pago real para Yape y Plin, usar el precio de tu casa de cambio y no una tasa media, y el análisis regulatorio. Lo que sigue: un precio que se ajusta según la demanda.",
    show: "Lo que falta: un socio de pago real para Yape y Plin, usar el precio de tu casa de cambio y no una tasa media, y el análisis regulatorio. Lo que sigue: un precio que se ajusta según la demanda.",
  },
  E12: {
    say: "Separa. Tu dólar a precio fijo, entre personas. Pruébalo en un minuto, sin otra persona.",
    show: "Separa. Tu dólar a precio fijo, entre personas. Pruébalo en un minuto, sin otra persona.",
  },
};
