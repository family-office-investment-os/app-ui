import type { EngineEvaluationResponse, VaultState } from "../types/models";
import { buildZeroPiiPayload } from "./scrubber";

export interface GatekeeperFormInput {
  offline_fallback: boolean;
  broad_index_above_200d_ma: boolean;
  real_2y_yield_rolling_over: boolean;
  vix: number;
  rsi_14: number;
  washout_score: number;
  earnings_revisions_trend: "POSITIVE" | "FLAT" | "NEGATIVE";
  institutional_positioning?: "CROWDED" | "NEUTRAL" | "WASHED_OUT";
  central_bank_tone?: "HAWKISH" | "SHIFTING" | "DOVISH";
  global_leading?: {
    jgb_10y_below_200d_ma: boolean;
    korea_10y_below_200d_ma: boolean;
    aud_jpy_trending_higher: boolean;
    dxy_weakening: boolean;
    asia_tech_reversal_signal: boolean;
  };
}

export interface EvaluateOptions {
  invokeCouncil?: boolean;
  gatekeeperInput?: GatekeeperFormInput;
}

export interface TrancheOrderRequestItem {
  ticker: string;
  weight_pct: number;
  limit_price_foreign: number;
  fx_rate_foreign_to_base: number;
}

export interface TrancheTicketsResponse {
  tranche_schedule: "HOLD" | "STAGE_T1_ONLY" | "V_BOTTOM_40_30_30" | "U_BOTTOM_5X20";
  tranches: {
    tranche_number: number;
    tranche_pct: number;
    tranche_budget_base: number;
    tickets: {
      ticker: string;
      tranche_allocation_base: number;
      allocation_foreign: number;
      limit_price_foreign: number;
      fx_rate_foreign_to_base: number;
      shares: number;
      actual_cash_required_base: number;
      residual_cash_base: number;
    }[];
  }[];
  disclaimer: string;
}

export async function evaluateWithCoreEngine(
  state: VaultState,
  options: EvaluateOptions = {},
): Promise<EngineEvaluationResponse> {
  const { engine_url, license_key, provider, api_key } = state.byok_settings;
  const sanitizedLedger = buildZeroPiiPayload(state);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${license_key}`,
  };

  if (options.invokeCouncil && api_key.trim().length > 0) {
    headers["X-BYOK-Provider"] = provider;
    headers["X-BYOK-Provider-Key"] = api_key.trim();
  }

  const res = await fetch(`${engine_url.replace(/\/$/, "")}/v1/evaluate`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      ledger: sanitizedLedger,
      gatekeeper_input: options.gatekeeperInput,
      invoke_council: Boolean(options.invokeCouncil),
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      errBody.error ?? `Core engine returned HTTP ${res.status}`,
    );
  }

  return (await res.json()) as EngineEvaluationResponse;
}

export async function fetchTrancheTickets(
  state: VaultState,
  payload: {
    tranche_schedule: "HOLD" | "STAGE_T1_ONLY" | "V_BOTTOM_40_30_30" | "U_BOTTOM_5X20";
    total_deployment_budget_base: number;
    orders: TrancheOrderRequestItem[];
  },
): Promise<TrancheTicketsResponse> {
  const { engine_url, license_key } = state.byok_settings;
  const res = await fetch(`${engine_url.replace(/\/$/, "")}/v1/tranche-tickets`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${license_key}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      errBody.error ?? `Tranche ticket endpoint returned HTTP ${res.status}`,
    );
  }

  return (await res.json()) as TrancheTicketsResponse;
}
