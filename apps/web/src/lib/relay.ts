export type RelayParams = { func: string; auth: string[] } | { xdr: string };

const MAX_XDR_CHARS = 200_000;
const MAX_AUTH_ENTRIES = 20;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const isXdr = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= MAX_XDR_CHARS && BASE64.test(v);

export function relayParams(body: unknown): RelayParams | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const { func, auth, xdr } = body as Record<string, unknown>;
  if (func !== undefined && xdr !== undefined) return null;
  if (xdr !== undefined) return isXdr(xdr) ? { xdr } : null;
  if (!isXdr(func)) return null;
  if (auth === undefined) return { func, auth: [] };
  if (!Array.isArray(auth) || auth.length > MAX_AUTH_ENTRIES || !auth.every(isXdr)) return null;
  return { func, auth };
}
