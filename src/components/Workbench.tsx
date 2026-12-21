import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Moon, Sun } from "lucide-react";
import { BarbellScale } from "../design-system/domain/BarbellScale";
import { KpiRibbon } from "../design-system/domain/KpiRibbon";
import { AllocationMatrix } from "../design-system/domain/AllocationMatrix";
import {
  GatekeeperBanner,
  type GatekeeperBannerProps,
} from "../design-system/domain/GatekeeperBanner";
import {
  normalizeFourPillars,
  type FourPillarWeights,
} from "../design-system/domain/barbellMath";
import { MANDATORY_DISCLAIMER } from "../types/models";

interface WorkbenchProps {
  theme: "command" | "boardroom";
  onToggleTheme: () => void;
  privacyShield: boolean;
  onTogglePrivacy: () => void;
  onExitWorkbench: () => void;
}

interface WorkbenchPreset {
  id: string;
  label: string;
  totalAssets: number;
  totalReturnPct: number;
  sharpe: number;
  sortino: number;
  peakDeltaPct: number;
  weights: FourPillarWeights;
  gatekeeper: GatekeeperBannerProps;
}

// 100% Anonymized Synthetic Fixtures (Zero Personal Balances)
const WORKBENCH_PRESETS: WorkbenchPreset[] = [
  {
    id: "sheet06",
    label: "Sheet 06 Baseline",
    totalAssets: 114810,
    totalReturnPct: 13.85,
    sharpe: 0.85,
    sortino: 1.21,
    peakDeltaPct: 0.0,
    weights: {
      liquidStagingPct: 21.8,
      physicalInfraPct: 18.4,
      monetaryScarcityPct: 28.8,
      defensiveYieldPct: 31.0,
    },
    gatekeeper: {
      status: "YELLOW",
      trancheSchedule: "STAGE_T1_ONLY",
      trancheAuthorized:
        "YELLOW (Cautious Staging): Stage Tranche 1 only via GTC limit orders on defensive assets.",
      zweigState: { state: "IDLE", ema_10: 0.48, ema_5: 0.51, days_elapsed: 0 },
      globalLeadingConfirmations: 2,
    },
  },
  {
    id: "peak",
    label: "Cycle Peak (GREEN)",
    totalAssets: 250000,
    totalReturnPct: 24.5,
    sharpe: 1.62,
    sortino: 2.18,
    peakDeltaPct: 0.0,
    weights: {
      liquidStagingPct: 20.0,
      physicalInfraPct: 28.0,
      monetaryScarcityPct: 27.0,
      defensiveYieldPct: 25.0,
    },
    gatekeeper: {
      status: "GREEN",
      trancheSchedule: "V_BOTTOM_40_30_30",
      trancheAuthorized:
        "GREEN (V-Bottom Release): Deploy 3 tranches (40% / 30% / 30%) over 4–6 weeks.",
      zweigState: { state: "TRIGGERED", ema_10: 0.638, ema_5: 0.682, days_elapsed: 7 },
      globalLeadingConfirmations: 5,
    },
  },
  {
    id: "drawdown",
    label: "Drawdown (RED)",
    totalAssets: 100000,
    totalReturnPct: -8.4,
    sharpe: -0.45,
    sortino: -0.62,
    peakDeltaPct: -11.2,
    weights: {
      liquidStagingPct: 45.0,
      physicalInfraPct: 25.0,
      monetaryScarcityPct: 15.0,
      defensiveYieldPct: 15.0,
    },
    gatekeeper: {
      status: "RED",
      trancheSchedule: "HOLD",
      trancheAuthorized:
        "RED (Hold Fire): Freeze offensive orders and preserve liquid staging wall.",
      zweigState: { state: "ARMED", ema_10: 0.362, ema_5: 0.341, days_elapsed: 3 },
      globalLeadingConfirmations: 1,
    },
  },
  {
    id: "yellow_late",
    label: "Pre-Turn (YELLOW-LATE)",
    totalAssets: 150000,
    totalReturnPct: 4.2,
    sharpe: 0.38,
    sortino: 0.55,
    peakDeltaPct: -4.8,
    weights: {
      liquidStagingPct: 35.0,
      physicalInfraPct: 24.0,
      monetaryScarcityPct: 22.0,
      defensiveYieldPct: 19.0,
    },
    gatekeeper: {
      status: "YELLOW-LATE",
      trancheSchedule: "STAGE_T1_ONLY",
      trancheAuthorized:
        "YELLOW-LATE (Pre-Turn): Global leading indicators confirming. Stage GTC limits and monitor Zweig clock.",
      zweigState: { state: "ARMED", ema_10: 0.542, ema_5: 0.605, days_elapsed: 6 },
      globalLeadingConfirmations: 4,
    },
  },
];

export function Workbench({
  theme,
  onToggleTheme,
  privacyShield,
  onTogglePrivacy,
  onExitWorkbench,
}: WorkbenchProps) {
  const initial = WORKBENCH_PRESETS[0]!;
  const [activePreset, setActivePreset] = useState(initial.id);
  const [totalAssets, setTotalAssets] = useState(initial.totalAssets);
  const [totalReturnPct, setTotalReturnPct] = useState(initial.totalReturnPct);
  const [sharpe, setSharpe] = useState(initial.sharpe);
  const [sortino, setSortino] = useState(initial.sortino);
  const [peakDeltaPct, setPeakDeltaPct] = useState(initial.peakDeltaPct);

  const [liquidStaging, setLiquidStaging] = useState(initial.weights.liquidStagingPct);
  const [physicalInfra, setPhysicalInfra] = useState(initial.weights.physicalInfraPct);
  const [monetaryScarcity, setMonetaryScarcity] = useState(
    initial.weights.monetaryScarcityPct,
  );
  const [defensiveYield, setDefensiveYield] = useState(
    initial.weights.defensiveYieldPct,
  );

  const [gkStatus, setGkStatus] =
    useState<GatekeeperBannerProps["status"]>(initial.gatekeeper.status);
  const [gkSchedule, setGkSchedule] =
    useState<GatekeeperBannerProps["trancheSchedule"]>(
      initial.gatekeeper.trancheSchedule,
    );
  const [gkText, setGkText] = useState(initial.gatekeeper.trancheAuthorized);
  const [zweigStateName, setZweigStateName] = useState<
    GatekeeperBannerProps["zweigState"]["state"]
  >(initial.gatekeeper.zweigState.state);
  const [zweigDays, setZweigDays] = useState(initial.gatekeeper.zweigState.days_elapsed);
  const [zweigEma10, setZweigEma10] = useState(initial.gatekeeper.zweigState.ema_10);
  const [zweigEma5, setZweigEma5] = useState(initial.gatekeeper.zweigState.ema_5);
  const [globalConf, setGlobalConf] = useState(
    initial.gatekeeper.globalLeadingConfirmations ?? 2,
  );

  function loadPreset(preset: WorkbenchPreset) {
    setActivePreset(preset.id);
    setTotalAssets(preset.totalAssets);
    setTotalReturnPct(preset.totalReturnPct);
    setSharpe(preset.sharpe);
    setSortino(preset.sortino);
    setPeakDeltaPct(preset.peakDeltaPct);
    setLiquidStaging(preset.weights.liquidStagingPct);
    setPhysicalInfra(preset.weights.physicalInfraPct);
    setMonetaryScarcity(preset.weights.monetaryScarcityPct);
    setDefensiveYield(preset.weights.defensiveYieldPct);
    setGkStatus(preset.gatekeeper.status);
    setGkSchedule(preset.gatekeeper.trancheSchedule);
    setGkText(preset.gatekeeper.trancheAuthorized);
    setZweigStateName(preset.gatekeeper.zweigState.state);
    setZweigDays(preset.gatekeeper.zweigState.days_elapsed);
    setZweigEma10(preset.gatekeeper.zweigState.ema_10);
    setZweigEma5(preset.gatekeeper.zweigState.ema_5);
    setGlobalConf(preset.gatekeeper.globalLeadingConfirmations ?? 0);
  }

  const normalized = normalizeFourPillars({
    liquidStagingPct: liquidStaging,
    physicalInfraPct: physicalInfra,
    monetaryScarcityPct: monetaryScarcity,
    defensiveYieldPct: defensiveYield,
  });

  return (
    <div className="min-h-screen flex flex-col fo-canvas">
      <header
        className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b-2"
        style={{
          backgroundColor: "var(--fo-header-bg)",
          color: "var(--fo-header-text)",
          borderBottomColor: "var(--fo-accent-gold)",
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitWorkbench}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-slate-500 hover:border-gold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to OS
          </button>
          <div>
            <h1 className="text-base font-semibold">
              Design System Workbench (<span className="font-mono text-gold">/#/workbench</span>)
            </h1>
            <p className="text-[11px] opacity-75">
              Rapid-Prototyping Playground · Anonymized Fixtures Only
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-slate-500"
          >
            {theme === "command" ? (
              <>
                <Sun className="w-3.5 h-3.5 text-gold" /> Boardroom Light
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-gold" /> Command Dark
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onTogglePrivacy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold"
            style={{
              backgroundColor: privacyShield ? "var(--fo-accent-gold)" : "transparent",
              color: privacyShield ? "#0B2545" : "var(--fo-header-text)",
              border: "1px solid var(--fo-accent-gold)",
            }}
          >
            {privacyShield ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {privacyShield ? "Privacy Shield ON" : "Privacy Shield OFF"}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 space-y-6">
        {/* Preset Selector */}
        <div className="fo-surface rounded-lg border p-4 space-y-3 text-xs no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">Anonymized Fixture Presets:</span>
            <div className="flex flex-wrap gap-2">
              {WORKBENCH_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => loadPreset(p)}
                  className="px-3 py-1.5 rounded font-medium border transition"
                  style={{
                    backgroundColor:
                      activePreset === p.id
                        ? "var(--fo-accent-gold)"
                        : "var(--fo-surface-elevated)",
                    color:
                      activePreset === p.id
                        ? "#0B2545"
                        : "var(--fo-text-primary)",
                    borderColor: "var(--fo-border)",
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t tabular-nums" style={{ borderColor: "var(--fo-border)" }}>
            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="fo-text-secondary">Physical Infra</span>
                <strong>{normalized.physicalInfraPct.toFixed(1)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={physicalInfra}
                onChange={(e) => setPhysicalInfra(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="fo-text-secondary">Monetary Scarcity</span>
                <strong>{normalized.monetaryScarcityPct.toFixed(1)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={monetaryScarcity}
                onChange={(e) => setMonetaryScarcity(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="fo-text-secondary">Liquid Staging Wall</span>
                <strong>{normalized.liquidStagingPct.toFixed(1)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={liquidStaging}
                onChange={(e) => setLiquidStaging(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="fo-text-secondary">Zweig Countdown Day</span>
                <strong>{zweigDays}/10</strong>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={zweigDays}
                onChange={(e) => setZweigDays(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>
        </div>

        {/* All 4 Production Domain Components */}
        <GatekeeperBanner
          status={gkStatus}
          trancheSchedule={gkSchedule}
          trancheAuthorized={gkText}
          zweigState={{
            state: zweigStateName,
            ema_10: zweigEma10,
            ema_5: zweigEma5,
            days_elapsed: zweigDays,
          }}
          globalLeadingConfirmations={globalConf}
        />

        <KpiRibbon
          totalAssetsBase={totalAssets}
          baseCurrency="USD"
          totalReturnPct={totalReturnPct}
          sharpeRatio={sharpe}
          sortinoRatio={sortino}
          peakDeltaPct={peakDeltaPct}
          isMasked={privacyShield}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <BarbellScale
            physicalInfraPct={normalized.physicalInfraPct}
            monetaryScarcityPct={normalized.monetaryScarcityPct}
            liquidStagingPct={normalized.liquidStagingPct}
            defensiveYieldPct={normalized.defensiveYieldPct}
          />
          <AllocationMatrix
            weights={normalized}
            totalValueBase={totalAssets}
            baseCurrency="USD"
            isMasked={privacyShield}
          />
        </div>
      </main>

      <footer
        className="border-t px-6 py-4 text-[11px] fo-text-secondary"
        style={{ borderColor: "var(--fo-border)" }}
      >
        <div className="max-w-6xl mx-auto">{MANDATORY_DISCLAIMER}</div>
      </footer>
    </div>
  );
}
