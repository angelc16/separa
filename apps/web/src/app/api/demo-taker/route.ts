import { CodedError, apiError } from "@/lib/api-errors";
import { demoTake, demoTakerAddress } from "@/lib/server";

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return apiError("DEMO_DISABLED", 403);
  if (request.headers.get("origin") !== new URL(request.url).origin) return apiError("FORBIDDEN_ORIGIN", 403);
  const body = (await request.json().catch(() => null)) as { id?: string } | null;
  if (!body || typeof body.id !== "string" || !/^\d{1,19}$/.test(body.id)) return apiError("INVALID_BODY", 400);
  try {
    return Response.json({ hash: await demoTake(BigInt(body.id)) });
  } catch (e) {
    if (e instanceof CodedError) return apiError(e.code, e.code === "DEMO_NOT_TAKEABLE" ? 409 : 500, e.message);
    return apiError("DEMO_TAKE_FAILED", 500, (e as Error).message);
  }
}

export async function GET() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return apiError("DEMO_DISABLED", 403);
  try {
    return Response.json({ address: demoTakerAddress() });
  } catch (e) {
    if (e instanceof CodedError) return apiError(e.code, 500);
    throw e;
  }
}
