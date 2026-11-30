export type Published = { price: bigint; at: number };

/**
 * Decide si el feeder publica. Con override activo, la web (/api/demo-price) ya publica cada paso del guion:
 * el feeder solo lo refresca si quedó quieto, porque si no, una lectura vieja del override puede pisar
 * el precio nuevo en el mismo bucket del oráculo.
 */
export function shouldPublish(o: {
  source: "override" | "reflector";
  price: bigint;
  onchain: Published | null;
  now: number;
  heartbeatS: number;
  overrideRefreshS: number;
}): boolean {
  if (!o.onchain) return true;
  const age = o.now - o.onchain.at;
  if (o.source === "override") return age >= o.overrideRefreshS;
  return o.onchain.price !== o.price || age >= o.heartbeatS;
}
