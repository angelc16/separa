import { CodedError, apiError } from "@/lib/api-errors";
import { rateLimiter } from "@/lib/rate-limit";
import { sponsorSubmit } from "@/lib/server";

const MAX_XDR_CHARS = 200_000;
const allow = rateLimiter(20, 60_000);

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return apiError("FORBIDDEN_ORIGIN", 403);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (!allow(ip)) return apiError("RATE_LIMITED", 429);
  const body = (await request.json().catch(() => null)) as { xdr?: string } | null;
  if (!body || typeof body.xdr !== "string" || body.xdr.length > MAX_XDR_CHARS) return apiError("INVALID_BODY", 400);
  try {
    return Response.json({ hash: await sponsorSubmit(body.xdr) });
  } catch (e) {
    if (e instanceof CodedError) {
      const status = e.code === "SPONSOR_REFUSED" ? 403 : e.code === "INVALID_BODY" ? 400 : 502;
      return apiError(e.code, status, e.message);
    }
    return apiError("SPONSOR_FAILED", 502, (e as Error).message);
  }
}
