/** Error del contrato `separa` cuando no hay precio del oráculo para una fecha de pago (`Error::NoPrice`). */
const NO_PRICE = /Error\(Contract, #13\)/;

/**
 * Un pacto queda trabado si su fecha de pago no tiene precio y ya pasó más de `max_staleness`: el feeder
 * solo publica con la hora actual, así que ese hueco no se llena nunca y reintentarlo solo llena el log.
 */
export function isStuck(o: { message: string; fixing: number; now: number; maxStalenessS: number }): boolean {
  return NO_PRICE.test(o.message) && o.now - o.fixing > o.maxStalenessS;
}
