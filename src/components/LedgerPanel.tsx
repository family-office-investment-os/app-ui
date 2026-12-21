import React, { useState } from "react";
import { Plus, Trash2, Upload, Sparkles, Check, RotateCcw } from "lucide-react";
import type {
  AllWeatherQuadrant,
  AssetClass,
  Holding,
  MacroSleeve,
  VaultState,
} from "../types/models";
import {
  draftToHolding,
  parseBrokerageCsv,
  parseStatementWithBYOK,
  type ExtractedHoldingDraft,
} from "../lib/statementParser";

interface LedgerPanelProps {
  vault: VaultState;
  isMasked: boolean;
  onUpdateHoldings: (next: Holding[]) => void;
  onResetDemo: () => void;
  onNotify: (msg: string) => void;
  onError: (err: string) => void;
}

const ASSET_CLASSES: AssetClass[] = [
  "ETF",
  "Equity",
  "Fixed_Income",
  "Cash_Staging",
  "Crypto",
  "Real_Estate",
  "Collectible_LPP",
  "Private_Market",
];

const SLEEVES: MacroSleeve[] = [
  "Physical_Infrastructure",
  "Hard_Scarcity",
  "Defensive_Yield",
  "Liquid_Staging",
  "Satellite_Growth",
];

const QUADRANTS: AllWeatherQuadrant[] = [
  "Rising_Growth",
  "Falling_Growth",
  "Rising_Inflation",
  "Falling_Inflation",
];

export function LedgerPanel({
  vault,
  isMasked,
  onUpdateHoldings,
  onResetDemo,
  onNotify,
  onError,
}: LedgerPanelProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [rawPaste, setRawPaste] = useState("");
  const [parsing, setParsing] = useState(false);
  const [drafts, setDrafts] = useState<ExtractedHoldingDraft[]>([]);

  // Manual Add Form state
  const [ticker, setTicker] = useState("");
  const [assetName, setAssetName] = useState("");
  const [assetClass, setAssetClass] = useState<AssetClass>("ETF");
  const [sleeve, setSleeve] = useState<MacroSleeve>("Physical_Infrastructure");
  const [quadrant, setQuadrant] = useState<AllWeatherQuadrant>("Rising_Inflation");
  const [currency, setCurrency] = useState("USD");
  const [units, setUnits] = useState(100);
  const [costBasis, setCostBasis] = useState(50);
  const [price, setPrice] = useState(55);
  const [fxRate, setFxRate] = useState(1.0);
  const [mer, setMer] = useState(0.2);
  const [yieldPct, setYieldPct] = useState(2.0);
  const [accountId, setAccountId] = useState(
    vault.accounts[0]?.account_id ?? "",
  );

  function handleAddHolding(e: React.FormEvent) {
    e.preventDefault();
    if (!assetName.trim()) {
      onError("Asset Name is required.");
      return;
    }
    const newHolding: Holding = {
      holding_id: globalThis.crypto.randomUUID(),
      account_id: accountId || vault.accounts[0]!.account_id,
      ticker: ticker.trim() ? ticker.trim().toUpperCase() : undefined,
      asset_name: assetName.trim(),
      asset_class: assetClass,
      macro_sleeve: sleeve,
      all_weather_quadrant: quadrant,
      native_currency: currency.toUpperCase(),
      units,
      unit_cost_basis: costBasis,
      current_price: price,
      entry_fx_rate_to_base: fxRate,
      current_fx_rate_to_base: fxRate,
      annual_mer_pct: mer,
      annual_yield_pct: yieldPct,
      asset_jurisdiction: currency.toUpperCase() === "CAD" ? "CA" : "US",
      provenance: "Manual",
      last_updated: new Date().toISOString(),
    };
    onUpdateHoldings([...vault.holdings, newHolding]);
    setTicker("");
    setAssetName("");
    setShowAddForm(false);
    onNotify(`Added ${newHolding.asset_name} to local ledger.`);
  }

  function handleDelete(holdingId: string) {
    onUpdateHoldings(vault.holdings.filter((h) => h.holding_id !== holdingId));
    onNotify("Holding removed from local ledger.");
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseBrokerageCsv(text);
    if (parsed.length === 0) {
      onError(
        "No valid rows found in CSV. Ensure headers include Ticker, Units, Cost Basis, and Current Price.",
      );
      return;
    }
    setDrafts(parsed);
    onNotify(
      `Parsed ${parsed.length} row(s) offline. Review below before committing to vault.`,
    );
  }

  async function handleByokParse() {
    if (!rawPaste.trim()) {
      onError("Paste scrubbed statement text first.");
      return;
    }
    setParsing(true);
    try {
      const parsed = await parseStatementWithBYOK(
        rawPaste,
        vault.byok_settings.provider,
        vault.byok_settings.api_key,
      );
      setDrafts(parsed);
      onNotify(
        `BYOK parser extracted ${parsed.length} holding(s) after local PII scrubbing. Verify below before saving.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : "BYOK statement parsing failed.");
    } finally {
      setParsing(false);
    }
  }

  function commitDrafts() {
    const targetAccount = accountId || vault.accounts[0]!.account_id;
    const newHoldings = drafts.map((d) => draftToHolding(d, targetAccount, 1.0));
    onUpdateHoldings([...vault.holdings, ...newHoldings]);
    setDrafts([]);
    setRawPaste("");
    onNotify(
      `Committed ${newHoldings.length} verified holding(s) into local ledger.`,
    );
  }

  return (
    <div className="space-y-6">
      {/* Main Ledger Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-royal">
            Borderless Multi-Currency Ledger ({vault.holdings.length} positions)
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((s) => !s)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-royal text-white text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Add Holding
            </button>
            <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-royal text-royal text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs text-slate-600 hover:text-royal"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Sheet 06 Demo
            </button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddHolding}
            className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"
          >
            <input
              placeholder="Ticker (e.g., VFV)"
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              className="border border-slate-300 rounded px-2 py-1.5"
            />
            <input
              placeholder="Asset Name *"
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              className="border border-slate-300 rounded px-2 py-1.5"
              required
            />
            <select
              value={assetClass}
              onChange={(e) => setAssetClass(e.target.value as AssetClass)}
              className="border border-slate-300 rounded px-2 py-1.5"
            >
              {ASSET_CLASSES.map((ac) => (
                <option key={ac} value={ac}>
                  {ac}
                </option>
              ))}
            </select>
            <select
              value={sleeve}
              onChange={(e) => setSleeve(e.target.value as MacroSleeve)}
              className="border border-slate-300 rounded px-2 py-1.5"
            >
              {SLEEVES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
            <select
              value={quadrant}
              onChange={(e) => setQuadrant(e.target.value as AllWeatherQuadrant)}
              className="border border-slate-300 rounded px-2 py-1.5"
            >
              {QUADRANTS.map((q) => (
                <option key={q} value={q}>
                  {q.replace("_", " ")}
                </option>
              ))}
            </select>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="border border-slate-300 rounded px-2 py-1.5"
            >
              {vault.accounts.map((a) => (
                <option key={a.account_id} value={a.account_id}>
                  {a.label} ({a.tax_primitive})
                </option>
              ))}
            </select>
            <input
              placeholder="Currency (USD/CAD/EUR)"
              value={currency}
              maxLength={3}
              onChange={(e) => setCurrency(e.target.value)}
              className="border border-slate-300 rounded px-2 py-1.5"
            />
            <input
              type="number"
              step="any"
              placeholder="FX Rate to Base"
              value={fxRate}
              onChange={(e) => setFxRate(Number(e.target.value))}
              className="border border-slate-300 rounded px-2 py-1.5"
            />
            <label className="flex flex-col">
              <span className="text-[11px] text-slate-500">Units</span>
              <input
                type="number"
                step="any"
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
                className="border border-slate-300 rounded px-2 py-1"
              />
            </label>
            <label className="flex flex-col">
              <span className="text-[11px] text-slate-500">Unit Cost (Local)</span>
              <input
                type="number"
                step="any"
                value={costBasis}
                onChange={(e) => setCostBasis(Number(e.target.value))}
                className="border border-slate-300 rounded px-2 py-1"
              />
            </label>
            <label className="flex flex-col">
              <span className="text-[11px] text-slate-500">Current Price (Local)</span>
              <input
                type="number"
                step="any"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="border border-slate-300 rounded px-2 py-1"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col">
                <span className="text-[11px] text-slate-500">MER %</span>
                <input
                  type="number"
                  step="0.01"
                  value={mer}
                  onChange={(e) => setMer(Number(e.target.value))}
                  className="border border-slate-300 rounded px-2 py-1"
                />
              </label>
              <label className="flex flex-col">
                <span className="text-[11px] text-slate-500">Yield %</span>
                <input
                  type="number"
                  step="0.01"
                  value={yieldPct}
                  onChange={(e) => setYieldPct(Number(e.target.value))}
                  className="border border-slate-300 rounded px-2 py-1"
                />
              </label>
            </div>
            <div className="col-span-2 sm:col-span-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 rounded border border-slate-300 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-gold text-royal font-semibold"
              >
                Save Holding
              </button>
            </div>
          </form>
        )}

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5">Asset</th>
              <th className="px-4 py-2.5">Sleeve</th>
              <th className="px-4 py-2.5">Quadrant</th>
              <th className="px-4 py-2.5">CCY</th>
              <th className="px-4 py-2.5">Units</th>
              <th className="px-4 py-2.5">Price</th>
              <th className="px-4 py-2.5">MER %</th>
              <th className="px-4 py-2.5">Yield %</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {vault.holdings.map((h, i) => (
              <tr key={h.holding_id}>
                <td className="px-4 py-2.5 font-medium text-royal">
                  {isMasked ? `Asset_${i + 1}` : h.asset_name}
                </td>
                <td className="px-4 py-2.5">{h.macro_sleeve.replace("_", " ")}</td>
                <td className="px-4 py-2.5">
                  {h.all_weather_quadrant.replace("_", " ")}
                </td>
                <td className="px-4 py-2.5">{h.native_currency}</td>
                <td className="px-4 py-2.5">
                  {isMasked ? "—" : h.units.toLocaleString()}
                </td>
                <td className="px-4 py-2.5">
                  {isMasked ? "—" : h.current_price.toFixed(2)}
                </td>
                <td className="px-4 py-2.5">{h.annual_mer_pct.toFixed(2)}%</td>
                <td className="px-4 py-2.5">{h.annual_yield_pct.toFixed(2)}%</td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(h.holding_id)}
                    className="text-slate-400 hover:text-red-600"
                    title="Delete holding"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Spec 004 §2: BYOK Universal Statement Parser */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-royal">
              60-Second BYOK Statement Parser (Client-Side PII Pre-Scrubbed)
            </h3>
            <p className="text-slate-500">
              Paste raw text from any global brokerage statement (IBKR, UBS, Schwab, RBC, Wealthsimple).
              Account numbers, emails, SIN/SSNs, and postal codes are stripped in-browser before parsing.
            </p>
          </div>
          <button
            type="button"
            disabled={parsing}
            onClick={handleByokParse}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-gold text-royal font-semibold disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {parsing ? "Parsing..." : "Parse via BYOK"}
          </button>
        </div>

        <textarea
          rows={4}
          value={rawPaste}
          onChange={(e) => setRawPaste(e.target.value)}
          placeholder="Paste copied brokerage holdings table text here..."
          className="w-full border border-slate-300 rounded p-2.5 font-mono text-xs"
        />

        {/* Human-in-the-Loop Verification Table */}
        {drafts.length > 0 && (
          <div className="border border-amber-300 bg-amber-50/50 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-royal">
                Human Verification Screen ({drafts.length} extracted holdings — review before saving)
              </span>
              <button
                type="button"
                onClick={commitDrafts}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-700 text-white font-semibold"
              >
                <Check className="w-3.5 h-3.5" /> Confirm &amp; Commit to Vault
              </button>
            </div>
            <table className="w-full text-left text-xs bg-white rounded border border-slate-200">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2">Ticker</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">CCY</th>
                  <th className="px-3 py-2">Units</th>
                  <th className="px-3 py-2">Cost</th>
                  <th className="px-3 py-2">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {drafts.map((d, i) => (
                  <tr key={`${d.ticker}-${i}`}>
                    <td className="px-3 py-1.5 font-mono font-semibold">{d.ticker}</td>
                    <td className="px-3 py-1.5">{d.asset_name}</td>
                    <td className="px-3 py-1.5">{d.native_currency}</td>
                    <td className="px-3 py-1.5">{d.units}</td>
                    <td className="px-3 py-1.5">{d.unit_cost_basis}</td>
                    <td className="px-3 py-1.5">{d.current_price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
