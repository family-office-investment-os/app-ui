import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Download,
  Upload,
  Printer,
  RefreshCw,
  Eye,
  EyeOff,
  Layers,
  Activity,
  Settings,
  FileText,
  Sparkles,
  KeyRound,
  Moon,
  Sun,
  FlaskConical,
} from "lucide-react";
import { createSheet06DemoVault } from "./lib/demoData";
import { evaluateWithCoreEngine } from "./lib/engineClient";
import {
  decryptVaultState,
  encryptVaultState,
  saveEncryptedVaultToIDB,
  type EncryptedVaultFile,
} from "./lib/vault";
import {
  MANDATORY_DISCLAIMER,
  type EngineEvaluationResponse,
  type VaultState,
} from "./types/models";
import { LedgerPanel } from "./components/LedgerPanel";
import { OrderTicketMatrix } from "./components/OrderTicketMatrix";
import { ResearchInbox } from "./components/ResearchInbox";
import { EstateVaultPanel } from "./components/EstateVaultPanel";
import { ScenarioSimulator } from "./components/ScenarioSimulator";
import { Workbench } from "./components/Workbench";
import { KpiRibbon } from "./design-system/domain/KpiRibbon";
import { GatekeeperBanner } from "./design-system/domain/GatekeeperBanner";
import { BarbellScale } from "./design-system/domain/BarbellScale";
import { AllocationMatrix } from "./design-system/domain/AllocationMatrix";
import { sleevesToFourPillars } from "./design-system/domain/barbellMath";

type TabId =
  | "dashboard"
  | "ledger"
  | "gatekeeper"
  | "panel"
  | "estate"
  | "config"
  | "tearsheet";
type StakeholderView = "principal" | "cpa" | "privacy";

export default function App() {
  const [vault, setVault] = useState<VaultState>(() => createSheet06DemoVault());
  const [evaluation, setEvaluation] = useState<EngineEvaluationResponse | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [stakeholderView, setStakeholderView] = useState<StakeholderView>("principal");
  const [theme, setTheme] = useState<"command" | "boardroom">("command");
  const [privacyShield, setPrivacyShield] = useState(false);
  const [isWorkbench, setIsWorkbench] = useState(
    () => window.location.hash === "#/workbench",
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [vaultPassphrase, setVaultPassphrase] = useState("");

  // Gatekeeper controls
  const [above200, setAbove200] = useState(false);
  const [yieldRollover, setYieldRollover] = useState(false);
  const [vix, setVix] = useState(22);
  const [rsi14, setRsi14] = useState(45);
  const [washoutScore, setWashoutScore] = useState(2);
  const [earningsTrend, setEarningsTrend] = useState<"POSITIVE" | "FLAT" | "NEGATIVE">("FLAT");
  const [positioning, setPositioning] = useState<"CROWDED" | "NEUTRAL" | "WASHED_OUT">("NEUTRAL");
  const [cbTone, setCbTone] = useState<"HAWKISH" | "SHIFTING" | "DOVISH">("SHIFTING");

  // Sync data-theme attribute on root <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Hash router for /#/workbench
  useEffect(() => {
    const onHashChange = () => {
      setIsWorkbench(window.location.hash === "#/workbench");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  if (isWorkbench) {
    return (
      <Workbench
        theme={theme}
        onToggleTheme={() =>
          setTheme((t) => (t === "command" ? "boardroom" : "command"))
        }
        privacyShield={privacyShield}
        onTogglePrivacy={() => setPrivacyShield((p) => !p)}
        onExitWorkbench={() => {
          window.location.hash = "#/";
          setIsWorkbench(false);
        }}
      />
    );
  }

  const isMasked =
    privacyShield || (activeTab === "tearsheet" && stakeholderView === "privacy");

  async function runEvaluation(invokeCouncil = false) {
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const result = await evaluateWithCoreEngine(vault, {
        invokeCouncil,
        gatekeeperInput: {
          offline_fallback: false,
          broad_index_above_200d_ma: above200,
          real_2y_yield_rolling_over: yieldRollover,
          vix,
          rsi_14: rsi14,
          washout_score: washoutScore,
          earnings_revisions_trend: earningsTrend,
          institutional_positioning: positioning,
          central_bank_tone: cbTone,
        },
      });
      setEvaluation(result);
      setStatusMsg(
        invokeCouncil
          ? "Deterministic evaluation & BYOK advisory panel updated."
          : "Deterministic evaluation synced from core-engine.",
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reach core-engine.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleExportVault() {
    setErrorMsg(null);
    try {
      const encrypted = await encryptVaultState(vault, vaultPassphrase);
      await saveEncryptedVaultToIDB(encrypted);
      const blob = new Blob([JSON.stringify(encrypted, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `family-office-backup-${new Date().toISOString().slice(0, 10)}.vault.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg("AES-GCM encrypted .vault.json exported & saved to local IndexedDB.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Vault encryption failed.");
    }
  }

  async function handleImportVault(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as EncryptedVaultFile;
      const restored = await decryptVaultState(parsed, vaultPassphrase);
      setVault(restored);
      setStatusMsg("Encrypted vault decrypted and restored locally.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Decryption failed. Check passphrase.",
      );
    }
  }

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Dashboard & IPS", icon: <ShieldCheck className="w-4 h-4" /> },
    { id: "ledger", label: "Ledger & Importer", icon: <Layers className="w-4 h-4" /> },
    { id: "gatekeeper", label: "Gatekeeper & Tickets", icon: <Activity className="w-4 h-4" /> },
    { id: "panel", label: "Advisory & Research", icon: <Sparkles className="w-4 h-4" /> },
    { id: "estate", label: "Estate Vault (Local)", icon: <KeyRound className="w-4 h-4" /> },
    { id: "config", label: "Config & Backup", icon: <Settings className="w-4 h-4" /> },
    { id: "tearsheet", label: "Tearsheet Studio", icon: <FileText className="w-4 h-4" /> },
  ];

  // Peak delta vs. highest stored local snapshot (0.00% if at high-water mark)
  const highestSnapshotVal = vault.snapshots.reduce(
    (max, s) => Math.max(max, s.total_assets_base),
    evaluation?.metrics.total_value_base ?? 0,
  );
  const peakDeltaPct =
    evaluation && highestSnapshotVal > 0
      ? ((evaluation.metrics.total_value_base - highestSnapshotVal) /
          highestSnapshotVal) *
        100
      : 0;

  const fourPillars = evaluation
    ? sleevesToFourPillars(evaluation.metrics.sleeve_weights)
    : null;

  return (
    <div className="min-h-screen flex flex-col fo-canvas">
      {/* Top Institutional Header */}
      <header
        className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b-2"
        style={{
          backgroundColor: "var(--fo-header-bg)",
          color: "var(--fo-header-text)",
          borderBottomColor: "var(--fo-accent-gold)",
        }}
      >
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Family Office Decision OS
          </h1>
          <p className="text-xs opacity-75">
            Local-First Encrypted Ledger · Base Currency: {vault.user_config.base_currency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => {
              window.location.hash = "#/workbench";
              setIsWorkbench(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-slate-600 hover:border-gold"
          >
            <FlaskConical className="w-3.5 h-3.5 text-gold" /> Workbench
          </button>

          <button
            type="button"
            onClick={() =>
              setTheme((t) => (t === "command" ? "boardroom" : "command"))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-slate-600 hover:border-gold"
          >
            {theme === "command" ? (
              <>
                <Sun className="w-3.5 h-3.5 text-gold" /> Boardroom
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-gold" /> Command
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPrivacyShield((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition"
            style={{
              backgroundColor: privacyShield ? "var(--fo-accent-gold)" : "transparent",
              color: privacyShield ? "#0B2545" : "var(--fo-header-text)",
              borderColor: privacyShield ? "var(--fo-accent-gold)" : "#475569",
            }}
          >
            {privacyShield ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {privacyShield ? "Privacy Shield ON" : "Privacy Shield OFF"}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => runEvaluation(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: "var(--fo-accent-gold)", color: "#0B2545" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Evaluating..." : "Run Deterministic Engine"}
          </button>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav
        className="fo-surface border-b px-6 flex gap-2 overflow-x-auto no-print"
        style={{ borderColor: "var(--fo-border)" }}
      >
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className="inline-flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition"
            style={{
              borderBottomColor:
                activeTab === item.id ? "var(--fo-accent-gold)" : "transparent",
              color:
                activeTab === item.id
                  ? "var(--fo-text-primary)"
                  : "var(--fo-text-secondary)",
            }}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 space-y-6">
        {errorMsg && (
          <div className="no-print p-3 rounded bg-red-500/10 border border-red-500/40 text-red-400 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {statusMsg && (
          <div className="no-print p-3 rounded bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-xs flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* TAB 1: DASHBOARD & IPS GUARDRAILS */}
        {activeTab === "dashboard" && (
          <section className="space-y-6">
            {!evaluation || !fourPillars ? (
              <div className="fo-surface rounded-lg border p-8 text-center space-y-3">
                <h2 className="text-base font-semibold">
                  Sheet 06 Anonymized Demo Portfolio Loaded ({vault.holdings.length} Holdings)
                </h2>
                <p className="text-sm fo-text-secondary max-w-xl mx-auto">
                  Connected to{" "}
                  <code className="fo-surface-elevated px-1.5 py-0.5 rounded">
                    {vault.byok_settings.engine_url}
                  </code>
                  . Click <strong>Run Deterministic Engine</strong> to render your Macro Barbell
                  scale, KPI Ribbon, 4-Pillar Matrix, Gatekeeper Banner, and Scenario Simulator.
                </p>
                <button
                  type="button"
                  onClick={() => runEvaluation(false)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold"
                  style={{ backgroundColor: "var(--fo-accent-gold)", color: "#0B2545" }}
                >
                  <RefreshCw className="w-4 h-4" />
                  Run Deterministic Engine Now
                </button>
              </div>
            ) : (
              <>
                <GatekeeperBanner
                  status={evaluation.gatekeeper_regime.status}
                  trancheSchedule={evaluation.gatekeeper_regime.tranche_schedule}
                  trancheAuthorized={evaluation.gatekeeper_regime.tranche_authorized}
                  zweigState={evaluation.gatekeeper_regime.zweig_state}
                  globalLeadingConfirmations={
                    evaluation.gatekeeper_regime.global_leading_confirmations
                  }
                />

                <KpiRibbon
                  totalAssetsBase={evaluation.metrics.total_value_base}
                  baseCurrency={evaluation.base_currency}
                  totalReturnPct={evaluation.metrics.total_base_return_pct}
                  localReturnPct={evaluation.metrics.local_return_pct}
                  fxReturnPct={evaluation.metrics.fx_return_pct}
                  sharpeRatio={evaluation.metrics.sharpe_ratio}
                  sortinoRatio={evaluation.metrics.sortino_ratio}
                  peakDeltaPct={peakDeltaPct}
                  isMasked={isMasked}
                />

                {/* Non-Destructive Scenario Simulator + Snapshot Picker + BarbellScale + AllocationMatrix */}
                <ScenarioSimulator
                  baseWeights={fourPillars}
                  totalValueBase={evaluation.metrics.total_value_base}
                  baseCurrency={evaluation.base_currency}
                  isMasked={isMasked}
                  snapshots={vault.snapshots}
                  onSaveSnapshot={(snap) => {
                    setVault({ ...vault, snapshots: [snap, ...vault.snapshots] });
                    setStatusMsg(`Saved local balance sheet snapshot (${snap.date}).`);
                  }}
                />

                {/* IPS Guardrails Table */}
                <div className="fo-surface rounded-lg border overflow-hidden tearsheet-card">
                  <div
                    className="px-4 py-3 border-b flex items-center justify-between"
                    style={{ borderColor: "var(--fo-border)" }}
                  >
                    <h2 className="text-sm font-semibold">IPS Guardrail Audit</h2>
                    <span className="text-xs fo-text-secondary tabular-nums">
                      Weighted MER: {evaluation.metrics.weighted_mer_pct.toFixed(2)}% · Yield:{" "}
                      {evaluation.metrics.weighted_yield_pct.toFixed(2)}%
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr
                          className="border-b uppercase text-[11px] fo-text-secondary"
                          style={{
                            borderColor: "var(--fo-border)",
                            backgroundColor: "var(--fo-surface-elevated)",
                          }}
                        >
                          <th className="px-4 py-2.5">Rule</th>
                          <th className="px-4 py-2.5">Current</th>
                          <th className="px-4 py-2.5">Threshold</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {evaluation.ips_guardrails.map((g) => (
                          <tr
                            key={g.rule_id}
                            className="border-b"
                            style={{ borderColor: "var(--fo-border)" }}
                          >
                            <td className="px-4 py-2.5 font-medium">{g.rule_id}</td>
                            <td className="px-4 py-2.5 tabular-nums">{g.current_value}</td>
                            <td className="px-4 py-2.5 fo-text-secondary tabular-nums">
                              {g.threshold}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className="px-2 py-0.5 rounded font-semibold text-[11px]"
                                style={{
                                  backgroundColor:
                                    g.status === "PASS"
                                      ? "rgba(16, 185, 129, 0.16)"
                                      : g.status === "WARN"
                                        ? "rgba(245, 158, 11, 0.16)"
                                        : "rgba(239, 68, 68, 0.16)",
                                  color:
                                    g.status === "PASS"
                                      ? "var(--fo-accent-emerald)"
                                      : g.status === "WARN"
                                        ? "var(--fo-accent-amber)"
                                        : "var(--fo-accent-crimson)",
                                }}
                              >
                                {g.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 2: LEDGER CRUD + CSV & BYOK IMPORTER */}
        {activeTab === "ledger" && (
          <div className="text-slate-900">
            <LedgerPanel
              vault={vault}
              isMasked={isMasked}
              onUpdateHoldings={(holdings) => setVault({ ...vault, holdings })}
              onResetDemo={() => {
                setVault(createSheet06DemoVault());
                setStatusMsg("Reset to Sheet 06 anonymized demo ledger.");
              }}
              onNotify={(m) => {
                setErrorMsg(null);
                setStatusMsg(m);
              }}
              onError={(e) => {
                setStatusMsg(null);
                setErrorMsg(e);
              }}
            />
          </div>
        )}

        {/* TAB 3: GATEKEEPER & ORDER TICKET MATRIX */}
        {activeTab === "gatekeeper" && (
          <section className="space-y-6">
            {evaluation && (
              <GatekeeperBanner
                status={evaluation.gatekeeper_regime.status}
                trancheSchedule={evaluation.gatekeeper_regime.tranche_schedule}
                trancheAuthorized={evaluation.gatekeeper_regime.tranche_authorized}
                zweigState={evaluation.gatekeeper_regime.zweig_state}
                globalLeadingConfirmations={
                  evaluation.gatekeeper_regime.global_leading_confirmations
                }
              />
            )}

            <div className="bg-white text-slate-900 rounded-lg border border-slate-200 p-6 space-y-5">
              <h2 className="text-sm font-semibold text-royal">
                Pre-Flight Deployment Regime Inputs (Evaluated Server-Side in core-engine)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <label className="flex items-center gap-2 p-3 rounded border border-slate-200">
                  <input
                    type="checkbox"
                    checked={above200}
                    onChange={(e) => setAbove200(e.target.checked)}
                  />
                  Broad Index Above 200D MA
                </label>
                <label className="flex items-center gap-2 p-3 rounded border border-slate-200">
                  <input
                    type="checkbox"
                    checked={yieldRollover}
                    onChange={(e) => setYieldRollover(e.target.checked)}
                  />
                  Real 2Y Yield Rolling Over
                </label>
                <label className="flex flex-col gap-1 p-3 rounded border border-slate-200">
                  <span>Earnings Revisions</span>
                  <select
                    value={earningsTrend}
                    onChange={(e) =>
                      setEarningsTrend(e.target.value as "POSITIVE" | "FLAT" | "NEGATIVE")
                    }
                    className="border border-slate-300 rounded px-2 py-1"
                  >
                    <option value="POSITIVE">POSITIVE</option>
                    <option value="FLAT">FLAT</option>
                    <option value="NEGATIVE">NEGATIVE</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 p-3 rounded border border-slate-200">
                  <span>Institutional Positioning</span>
                  <select
                    value={positioning}
                    onChange={(e) =>
                      setPositioning(e.target.value as "CROWDED" | "NEUTRAL" | "WASHED_OUT")
                    }
                    className="border border-slate-300 rounded px-2 py-1"
                  >
                    <option value="CROWDED">CROWDED</option>
                    <option value="NEUTRAL">NEUTRAL</option>
                    <option value="WASHED_OUT">WASHED_OUT</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 p-3 rounded border border-slate-200">
                  <span>Central Bank Tone</span>
                  <select
                    value={cbTone}
                    onChange={(e) =>
                      setCbTone(e.target.value as "HAWKISH" | "SHIFTING" | "DOVISH")
                    }
                    className="border border-slate-300 rounded px-2 py-1"
                  >
                    <option value="HAWKISH">HAWKISH</option>
                    <option value="SHIFTING">SHIFTING</option>
                    <option value="DOVISH">DOVISH</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 p-3 rounded border border-slate-200">
                  <span>CBOE VIX ({vix})</span>
                  <input
                    type="number"
                    value={vix}
                    onChange={(e) => setVix(Number(e.target.value))}
                    className="border border-slate-300 rounded px-2 py-1 tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 p-3 rounded border border-slate-200">
                  <span>14-Day RSI ({rsi14})</span>
                  <input
                    type="number"
                    value={rsi14}
                    onChange={(e) => setRsi14(Number(e.target.value))}
                    className="border border-slate-300 rounded px-2 py-1 tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 p-3 rounded border border-slate-200">
                  <span>Washout Score (0–6)</span>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={washoutScore}
                    onChange={(e) => setWashoutScore(Number(e.target.value))}
                    className="border border-slate-300 rounded px-2 py-1 tabular-nums"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => runEvaluation(false)}
                className="px-4 py-2 rounded bg-royal text-white text-xs font-semibold hover:opacity-90"
              >
                Evaluate Regime in core-engine
              </button>
            </div>

            <div className="text-slate-900">
              <OrderTicketMatrix
                vault={vault}
                evaluation={evaluation}
                isMasked={isMasked}
                onError={(e) => setErrorMsg(e)}
              />
            </div>
          </section>
        )}

        {/* TAB 4: ADVISORY PANEL & RESEARCH INBOX */}
        {activeTab === "panel" && (
          <section className="space-y-6 text-slate-900">
            <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-royal">
                    Institutional Advisory Panel (Stateless BYOK)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Uses your personal API key from Config &amp; Backup. Zero keys stored on server.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runEvaluation(true)}
                  className="px-4 py-2 rounded bg-gold text-royal text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                >
                  Run BYOK Advisory Analysis
                </button>
              </div>

              {evaluation && evaluation.council_analysis.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {evaluation.council_analysis.map((item) => (
                    <div
                      key={item.desk_name}
                      className="p-4 rounded border border-slate-200 bg-slate-50 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-royal">{item.desk_name}</span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {item.provenance}
                        </span>
                      </div>
                      <p className="text-slate-700">{item.finding}</p>
                      <p className="text-royal font-medium">Action: {item.recommendation}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Enter your free Google AI Studio key in <strong>Config &amp; Backup</strong>, then
                  click <strong>Run BYOK Advisory Analysis</strong>.
                </p>
              )}
            </div>

            <ResearchInbox
              vault={vault}
              onApplySignals={(signals) => {
                if (signals.earnings_revisions_trend) {
                  setEarningsTrend(signals.earnings_revisions_trend);
                }
                if (signals.institutional_positioning) {
                  setPositioning(signals.institutional_positioning);
                }
                if (signals.central_bank_tone) {
                  setCbTone(signals.central_bank_tone);
                }
              }}
              onNotify={(m) => {
                setErrorMsg(null);
                setStatusMsg(m);
              }}
              onError={(e) => {
                setStatusMsg(null);
                setErrorMsg(e);
              }}
            />
          </section>
        )}

        {/* TAB 5: LOCAL-ONLY ESTATE VAULT */}
        {activeTab === "estate" && (
          <div className="text-slate-900">
            <EstateVaultPanel
              checklist={vault.estate_checklist}
              onChange={(estate_checklist) =>
                setVault({ ...vault, estate_checklist })
              }
            />
          </div>
        )}

        {/* TAB 6: CONFIG STUDIO & ENCRYPTED VAULT */}
        {activeTab === "config" && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-slate-900">
            <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-4 text-xs">
              <h2 className="text-sm font-semibold text-royal flex items-center gap-2">
                <Settings className="w-4 h-4" /> Engine &amp; BYOK Connection
              </h2>
              <label className="block space-y-1">
                <span className="text-slate-600">Core Engine URL</span>
                <input
                  type="text"
                  value={vault.byok_settings.engine_url}
                  onChange={(e) =>
                    setVault({
                      ...vault,
                      byok_settings: { ...vault.byok_settings, engine_url: e.target.value },
                    })
                  }
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-600">License Key (use lic_local_dev locally)</span>
                <input
                  type="text"
                  value={vault.byok_settings.license_key}
                  onChange={(e) =>
                    setVault({
                      ...vault,
                      byok_settings: { ...vault.byok_settings, license_key: e.target.value },
                    })
                  }
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-600">BYOK Provider</span>
                <select
                  value={vault.byok_settings.provider}
                  onChange={(e) =>
                    setVault({
                      ...vault,
                      byok_settings: {
                        ...vault.byok_settings,
                        provider: e.target.value as "gemini" | "openai" | "anthropic",
                      },
                    })
                  }
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                >
                  <option value="gemini">Google Gemini (AI Studio)</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-slate-600">Personal BYOK API Key (encrypted locally only)</span>
                <input
                  type="password"
                  placeholder="Paste your AI Studio / OpenAI / Anthropic key"
                  value={vault.byok_settings.api_key}
                  onChange={(e) =>
                    setVault({
                      ...vault,
                      byok_settings: { ...vault.byok_settings, api_key: e.target.value },
                    })
                  }
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </label>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-4 text-xs">
              <h2 className="text-sm font-semibold text-royal flex items-center gap-2">
                <Lock className="w-4 h-4" /> AES-GCM 256-Bit Encrypted Vault Backup
              </h2>
              <p className="text-slate-500">
                Zero cloud storage. Your entities, holdings, BYOK key, and local estate checklist
                are encrypted in-browser using PBKDF2 (100,000 iterations) + AES-GCM.
              </p>
              <label className="block space-y-1">
                <span className="text-slate-600">Vault Passphrase (min 8 chars)</span>
                <input
                  type="password"
                  value={vaultPassphrase}
                  onChange={(e) => setVaultPassphrase(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportVault}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-royal text-white font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Export Encrypted .vault.json
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-royal text-royal font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Import .vault.json
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportVault}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </section>
        )}

        {/* TAB 7: TEARSHEET STUDIO */}
        {activeTab === "tearsheet" && (
          <section className="space-y-4">
            <div className="no-print fo-surface rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium fo-text-secondary">Stakeholder View:</span>
                {(["principal", "cpa", "privacy"] as StakeholderView[]).map((view) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => setStakeholderView(view)}
                    className="px-3 py-1 rounded capitalize font-medium border"
                    style={{
                      backgroundColor:
                        stakeholderView === view
                          ? "var(--fo-accent-gold)"
                          : "var(--fo-surface-elevated)",
                      color:
                        stakeholderView === view
                          ? "#0B2545"
                          : "var(--fo-text-primary)",
                      borderColor: "var(--fo-border)",
                    }}
                  >
                    {view === "privacy" ? "Privacy-Shielded" : view}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold"
                style={{ backgroundColor: "var(--fo-accent-gold)", color: "#0B2545" }}
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save Boardroom PDF
              </button>
            </div>

            {evaluation && fourPillars ? (
              <div className="space-y-4">
                <KpiRibbon
                  totalAssetsBase={evaluation.metrics.total_value_base}
                  baseCurrency={evaluation.base_currency}
                  totalReturnPct={evaluation.metrics.total_base_return_pct}
                  localReturnPct={evaluation.metrics.local_return_pct}
                  fxReturnPct={evaluation.metrics.fx_return_pct}
                  sharpeRatio={evaluation.metrics.sharpe_ratio}
                  sortinoRatio={evaluation.metrics.sortino_ratio}
                  peakDeltaPct={peakDeltaPct}
                  isMasked={isMasked}
                />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <BarbellScale
                    physicalInfraPct={fourPillars.physicalInfraPct}
                    monetaryScarcityPct={fourPillars.monetaryScarcityPct}
                    liquidStagingPct={fourPillars.liquidStagingPct}
                    defensiveYieldPct={fourPillars.defensiveYieldPct}
                  />
                  <AllocationMatrix
                    weights={fourPillars}
                    totalValueBase={evaluation.metrics.total_value_base}
                    baseCurrency={evaluation.base_currency}
                    isMasked={isMasked}
                  />
                </div>
              </div>
            ) : (
              <div className="fo-surface rounded-lg border p-6 text-xs fo-text-secondary">
                Run the Deterministic Engine first to populate Tearsheet metrics.
              </div>
            )}
          </section>
        )}
      </main>

      {/* Mandatory Non-Advisory Footer (Spec 001 §6.2) */}
      <footer
        className="border-t px-6 py-4 text-[11px] fo-text-secondary leading-relaxed"
        style={{ borderColor: "var(--fo-border)" }}
      >
        <div className="max-w-6xl mx-auto">{MANDATORY_DISCLAIMER}</div>
      </footer>
    </div>
  );
}
