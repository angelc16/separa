import { addressKind } from "@/lib/address";
import { CodedError, apiError } from "@/lib/api-errors";
import { sendTestUsdc, sendTestUsdcSac } from "@/lib/server";

const FAUCET_AMOUNT = "5000";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { address?: string } | null;
  if (!body) return apiError("INVALID_BODY", 400);
  const kind = addressKind(body.address);
  if (!kind) return apiError("INVALID_ADDRESS", 400);
  try {
    const hash =
      kind === "contract"
        ? await sendTestUsdcSac(body.address!, FAUCET_AMOUNT)
        : await sendTestUsdc(body.address!, FAUCET_AMOUNT);
    return Response.json({ hash });
  } catch (e) {
    if (e instanceof CodedError) return apiError(e.code, 500);
    const codes = JSON.stringify((e as { response?: { data?: { extras?: { result_codes?: unknown } } } }).response?.data?.extras?.result_codes ?? "");
    if (codes.includes("op_no_trust")) return apiError("NO_TRUSTLINE", 400);
    return apiError("FAUCET_FAILED", 500, (e as Error).message);
  }
}
