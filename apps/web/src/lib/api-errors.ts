export type ApiErrorCode =
  | "INVALID_ADDRESS"
  | "INVALID_BODY"
  | "DEMO_DISABLED"
  | "RATE_OUT_OF_RANGE"
  | "SERVER_MISCONFIGURED"
  | "NO_TRUSTLINE"
  | "FAUCET_FAILED"
  | "ORACLE_UPDATE_FAILED"
  | "FORBIDDEN_ORIGIN"
  | "RELAYER_FAILED"
  | "DEMO_NOT_TAKEABLE"
  | "DEMO_TAKE_FAILED"
  | "SPONSOR_REFUSED"
  | "SPONSOR_FAILED"
  | "RATE_LIMITED";

export const API_ERRORS_EN: Record<ApiErrorCode, string> = {
  INVALID_ADDRESS: "Invalid Stellar address",
  INVALID_BODY: "Invalid request body",
  DEMO_DISABLED: "Demo mode is disabled",
  RATE_OUT_OF_RANGE: "Rate out of range (1–10 PEN per USD)",
  SERVER_MISCONFIGURED: "The server is missing a required secret",
  NO_TRUSTLINE: "The account has no trustline to the test USDC",
  FAUCET_FAILED: "Could not send test USDC",
  ORACLE_UPDATE_FAILED: "Could not update the oracle price",
  FORBIDDEN_ORIGIN: "Requests must come from this site",
  RELAYER_FAILED: "The fee relayer did not accept the transaction",
  DEMO_NOT_TAKEABLE: "The demo counterparty only accepts open demo offers (payments every 30 s)",
  DEMO_TAKE_FAILED: "The demo counterparty could not accept the offer",
  SPONSOR_REFUSED: "Separa only pays fees for Separa operations",
  SPONSOR_FAILED: "The network rejected the transaction",
  RATE_LIMITED: "Too many requests; try again in a minute",
};

export type ApiError = { code: ApiErrorCode; error: string; detail?: string };

export function apiError(code: ApiErrorCode, status: number, detail?: string) {
  const body: ApiError = { code, error: API_ERRORS_EN[code], ...(detail ? { detail: detail.slice(0, 200) } : {}) };
  return Response.json(body, { status });
}

export class CodedError extends Error {
  constructor(public code: ApiErrorCode, detail?: string) {
    super(detail ?? API_ERRORS_EN[code]);
  }
}
