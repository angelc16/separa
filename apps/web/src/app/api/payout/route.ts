import { CodedError, apiError } from "@/lib/api-errors";
import { payoutPartnerAddress } from "@/lib/server";

/** Dirección del socio de pago simulado (cobro en Yape/Plin), lista para recibir USDC de prueba. */
export async function GET() {
  try {
    return Response.json({ address: await payoutPartnerAddress() });
  } catch (e) {
    if (e instanceof CodedError) return apiError(e.code, 500);
    return apiError("SERVER_MISCONFIGURED", 500, (e as Error).message);
  }
}
