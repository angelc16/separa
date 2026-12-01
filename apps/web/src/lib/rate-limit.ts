/**
 * Límite simple en memoria: como mucho `max` usos por clave en `windowMs`.
 * En serverless cada instancia lleva su propia cuenta; frena abusos básicos, no ataques distribuidos.
 * Si se llena (`maxKeys`), descarta primero las claves vencidas y luego las más antiguas, nunca todas.
 */
export function rateLimiter(max: number, windowMs: number, maxKeys = 10_000) {
  const hits = new Map<string, number[]>();

  const evict = (now: number) => {
    for (const [k, ts] of hits) if (ts.every((t) => now - t >= windowMs)) hits.delete(k);
    for (const k of hits.keys()) {
      if (hits.size < maxKeys) break;
      hits.delete(k);
    }
  };

  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    hits.delete(key);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    if (hits.size >= maxKeys) evict(now);
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
