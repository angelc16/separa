import { CodedError, apiError } from "@/lib/api-errors";
import { relayParams } from "@/lib/relay";
import { relay } from "@/lib/server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return apiError("FORBIDDEN_ORIGIN", 403);
  const params = relayParams(await request.json().catch(() => null));
  if (!params) return apiError("INVALID_BODY", 400);
  try {
    const { status, body } = await relay(params);
    if (body === null) return apiError("RELAYER_FAILED", 502);
    return Response.json(body, { status: status >= 200 && status < 300 ? 200 : status });
  } catch (e) {
    if (e instanceof CodedError) return apiError(e.code, 500);
    return apiError("RELAYER_FAILED", 502, (e as Error).message);
  }
}
