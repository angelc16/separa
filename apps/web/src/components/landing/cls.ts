export const s = new Proxy({} as Record<string, string>, { get: (_, k) => `lp-${String(k)}` });
