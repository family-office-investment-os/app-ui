import React, { useState } from "react";
import { Calculator } from "lucide-react";
import type { EngineEvaluationResponse, VaultState } from "../types/models";
import {
  fetchTrancheTickets,
  type TrancheTicketsResponse,
} from "../lib/engineClient";

interface OrderTicketMatrixProps {
  vault: VaultState;
  evaluation: EngineEvaluationResponse | null;
  isMasked: boolean;
  onError: (err: string) => void;
}

export function OrderTicketMatrix({
  vault,
  evaluation,
  isMasked,
  onError,
}: OrderTicketMatrixProps) {
  const [budgetBase, setBudgetBase] = useState(25000);
  const [ticker, setTicker] = useState("SAMPLE_INFRA");
  const [limitPrice, setLimitPrice] = useState(58.0);
  const [fxRate, setFxRate] = useState(0.73);
  const [loading, setLoading] = useState(false);
  const [ticketsResult, setTicketsResult] =
    useState<TrancheTicketsResponse | null>(null);

  const schedule = evaluation?.gatekeeper_regime.tranche_schedule ?? "STAGE_T1_ONLY";

  async function generateTickets(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetchTrancheTickets(vault, {
        tranche_schedule: schedule,
        total_deployment_budget_base: budgetBase,
        orders: [
          {
            ticker: ticker.trim().toUpperCase() || "ASSET",
            weight_pct: 100,
            limit_price_foreign: limitPrice,
            fx_rate_foreign_to_base: fxRate,
          },
        ],
      });
      setTicketsResult(res);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to compute tranche tickets.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-royal">
            GTC Limit Order Ticket Matrix (Server-Floored in core-engine)
          </h3>
          <p className="text-slate-500">
            Active Schedule: <strong>{schedule}</strong> · Uses strict integer flooring (0.00% budget overrun).
          </p>
        </div>
      </div>

      <form
        onSubmit={generateTickets}
        className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <label className="flex flex-col gap-1">
          <span className="text-slate-600">
            Deployment Budget ({vault.user_config.base_currency})
          </span>
          <input
            type="number"
            min={1}
            step="any"
            value={budgetBase}
            onChange={(e) => setBudgetBase(Number(e.target.value))}
            className="border border-slate-300 rounded px-2.5 py-1.5"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-slate-600">Target Ticker</span>
          <input
            type="text"
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1.5"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-slate-600">Limit Price (Local)</span>
          <input
            type="number"
            step="any"
            min={0.01}
            value={limitPrice}
            onChange={(e) => setLimitPrice(Number(e.target.value))}
            className="border border-slate-300 rounded px-2.5 py-1.5"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-slate-600">FX Rate (Local → Base)</span>
          <input
            type="number"
            step="any"
            min={0.0001}
            value={fxRate}
            onChange={(e) => setFxRate(Number(e.target.value))}
            className="border border-slate-300 rounded px-2.5 py-1.5"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-gold text-royal font-semibold disabled:opacity-50"
        >
          <Calculator className="w-3.5 h-3.5" />
          {loading ? "Sizing..." : "Generate Tickets"}
        </button>
      </form>

      {ticketsResult && (
        <div className="pt-2">
          {ticketsResult.tranches.length === 0 ? (
            <div className="p-3 rounded bg-red-50 border border-red-200 text-red-800 font-medium">
              HOLD FIRE: Current regime authorizes 0 deployment tranches. Preserve liquid staging wall.
            </div>
          ) : (
            <table className="w-full text-left border border-slate-200 rounded overflow-hidden">
              <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">Tranche</th>
                  <th className="px-3 py-2">Split %</th>
                  <th className="px-3 py-2">Ticker</th>
                  <th className="px-3 py-2">Floored Shares</th>
                  <th className="px-3 py-2">Cash Required (Base)</th>
                  <th className="px-3 py-2">Residual Cash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ticketsResult.tranches.map((tr) =>
                  tr.tickets.map((tk) => (
                    <tr key={`${tr.tranche_number}-${tk.ticker}`}>
                      <td className="px-3 py-2 font-semibold text-royal">
                        Tranche {tr.tranche_number}
                      </td>
                      <td className="px-3 py-2">{tr.tranche_pct}%</td>
                      <td className="px-3 py-2 font-mono">{tk.ticker}</td>
                      <td className="px-3 py-2 font-bold text-royal">
                        {isMasked ? "—" : tk.shares.toLocaleString()}
                      </td>
                      <td className="px-3 py-2">
                        {isMasked
                          ? "Base-100"
                          : tk.actual_cash_required_base.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-emerald-700">
                        {isMasked ? "—" : tk.residual_cash_base.toFixed(2)}
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
