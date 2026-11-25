import { CodedError, apiError } from "@/lib/api-errors";
import { setDemoPrice } from "@/lib/server";

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return apiError("DEMO_DISABLED", 403);
  const body = (await request.json().catch(() => null)) as { rate?: number | null } | null;
  if (!body) return apiError("INVALID_BODY", 400);
  const { rate } = body;
  if (rate !== null && (typeof rate !== "number" || !(rate > 1 && rate < 10))) return apiError("RATE_OUT_OF_RANGE", 400);
  try {
    await setDemoPrice(rate);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof CodedError) return apiError(e.code, 500);
    return apiError("ORACLE_UPDATE_FAILED", 500, (e as Error).message);
  }
}
