import { useState } from "react";
import { RotateCcw, Sliders, Camera, Calendar } from "lucide-react";
import type { BalanceSheetSnapshot } from "../types/models";
import { BarbellScale } from "../design-system/domain/BarbellScale";
import { AllocationMatrix } from "../design-system/domain/AllocationMatrix";
import {
  normalizeFourPillars,
  type FourPillarWeights,
} from "../design-system/domain/barbellMath";

interface ScenarioSimulatorProps {
  baseWeights: FourPillarWeights;
  totalValueBase: number;
  baseCurrency: string;
  isMasked: boolean;
  snapshots: BalanceSheetSnapshot[];
  onSaveSnapshot: (snapshot: BalanceSheetSnapshot) => void;
}

export function ScenarioSimulator({
  baseWeights,
  totalValueBase,
  baseCurrency,
  isMasked,
  snapshots,
  onSaveSnapshot,
}: ScenarioSimulatorProps) {
  const [deltaStaging, setDeltaStaging] = useState(0);
  const [deltaInfra, setDeltaInfra] = useState(0);
  const [deltaScarcity, setDeltaScarcity] = useState(0);
  const [deltaYield, setDeltaYield] = useState(0);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string>("live");

  const simulatedWeights = normalizeFourPillars({
    liquidStagingPct: Math.max(0, baseWeights.liquidStagingPct + deltaStaging),
    physicalInfraPct: Math.max(0, baseWeights.physicalInfraPct + deltaInfra),
    monetaryScarcityPct: Math.max(
      0,
      baseWeights.monetaryScarcityPct + deltaScarcity,
    ),
    defensiveYieldPct: Math.max(0, baseWeights.defensiveYieldPct + deltaYield),
  });

  const isDirty =
    deltaStaging !== 0 ||
    deltaInfra !== 0 ||
    deltaScarcity !== 0 ||
    deltaYield !== 0;

  function resetSandbox() {
    setDeltaStaging(0);
    setDeltaInfra(0);
    setDeltaScarcity(0);
    setDeltaYield(0);
  }

  function applyPreset(preset: "deploy_infra" | "scarcity_drawdown" | "cash_fortress") {
    if (preset === "deploy_infra") {
      setDeltaStaging(-10);
      setDeltaInfra(10);
      setDeltaScarcity(0);
      setDeltaYield(0);
    } else if (preset === "scarcity_drawdown") {
      setDeltaStaging(5);
      setDeltaInfra(0);
      setDeltaScarcity(-10);
      setDeltaYield(5);
    } else {
      setDeltaStaging(15);
      setDeltaInfra(-5);
      setDeltaScarcity(-5);
      setDeltaYield(-5);
    }
  }

  function captureSnapshot() {
    const today = new Date().toISOString().slice(0, 10);
    onSaveSnapshot({
      snapshot_id: globalThis.crypto.randomUUID(),
      date: today,
      base_currency: baseCurrency,
      total_assets_base: totalValueBase,
      total_liabilities_base: 0,
      net_worth_base: totalValueBase,
    });
  }

  const activeSnapshot = snapshots.find(
    (s) => s.snapshot_id === selectedSnapshotId,
  );
  const displayedTotal = activeSnapshot
    ? activeSnapshot.total_assets_base
    : totalValueBase;

  return (
    <div className="space-y-4">
      {/* Snapshot Date Picker Bar */}
      <div className="fo-surface rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3 text-xs no-print">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 fo-gold" />
          <span className="font-semibold">Local Snapshot Date Picker:</span>
          <select
            value={selectedSnapshotId}
            onChange={(e) => setSelectedSnapshotId(e.target.value)}
            className="rounded border px-2.5 py-1 text-xs fo-surface-elevated"
            style={{ borderColor: "var(--fo-border)" }}
          >
            <option value="live">Current Live Evaluation</option>
            {snapshots.map((s) => (
              <option key={s.snapshot_id} value={s.snapshot_id}>
                {s.date} ({isMasked ? "Base-100" : `${s.base_currency} ${s.net_worth_base.toFixed(0)}`})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={captureSnapshot}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-semibold"
          style={{
            backgroundColor: "var(--fo-badge-bg)",
            color: "var(--fo-accent-gold)",
          }}
        >
          <Camera className="w-3.5 h-3.5" /> Save Local Snapshot
        </button>
      </div>

      {/* Non-Destructive Future Scenario Simulator */}
      <div className="fo-surface rounded-lg border p-5 space-y-4 text-xs no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 fo-gold" />
            <div>
              <h3 className="text-sm font-semibold">
                Non-Destructive Future Scenario Simulator
              </h3>
              <p className="fo-text-secondary">
                Preview barbell tilt and 4-pillar shifts safely—never mutates your encrypted vault.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPreset("deploy_infra")}
              className="px-2.5 py-1 rounded border fo-surface-elevated hover:opacity-80"
              style={{ borderColor: "var(--fo-border)" }}
            >
              Deploy 10% Staging → Infra
            </button>
            <button
              type="button"
              onClick={() => applyPreset("scarcity_drawdown")}
              className="px-2.5 py-1 rounded border fo-surface-elevated hover:opacity-80"
              style={{ borderColor: "var(--fo-border)" }}
            >
              Scarcity -10% Stress
            </button>
            <button
              type="button"
              onClick={() => applyPreset("cash_fortress")}
              className="px-2.5 py-1 rounded border fo-surface-elevated hover:opacity-80"
              style={{ borderColor: "var(--fo-border)" }}
            >
              +15% Cash Fortress
            </button>
            {isDirty && (
              <button
                type="button"
                onClick={resetSandbox}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded font-semibold"
                style={{ color: "var(--fo-accent-gold)" }}
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 tabular-nums">
          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="fo-text-secondary">Liquid Staging Δ</span>
              <strong>{deltaStaging >= 0 ? `+${deltaStaging}%` : `${deltaStaging}%`}</strong>
            </div>
            <input
              type="range"
              min={-20}
              max={25}
              step={1}
              value={deltaStaging}
              onChange={(e) => setDeltaStaging(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="fo-text-secondary">Physical Infra Δ</span>
              <strong>{deltaInfra >= 0 ? `+${deltaInfra}%` : `${deltaInfra}%`}</strong>
            </div>
            <input
              type="range"
              min={-20}
              max={25}
              step={1}
              value={deltaInfra}
              onChange={(e) => setDeltaInfra(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="fo-text-secondary">Monetary Scarcity Δ</span>
              <strong>{deltaScarcity >= 0 ? `+${deltaScarcity}%` : `${deltaScarcity}%`}</strong>
            </div>
            <input
              type="range"
              min={-20}
              max={25}
              step={1}
              value={deltaScarcity}
              onChange={(e) => setDeltaScarcity(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="fo-text-secondary">Defensive Yield Δ</span>
              <strong>{deltaYield >= 0 ? `+${deltaYield}%` : `${deltaYield}%`}</strong>
            </div>
            <input
              type="range"
              min={-20}
              max={25}
              step={1}
              value={deltaYield}
              onChange={(e) => setDeltaYield(Number(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
      </div>

      {/* Live Preview of BarbellScale + 4-Pillar AllocationMatrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BarbellScale
          physicalInfraPct={simulatedWeights.physicalInfraPct}
          monetaryScarcityPct={simulatedWeights.monetaryScarcityPct}
          liquidStagingPct={simulatedWeights.liquidStagingPct}
          defensiveYieldPct={simulatedWeights.defensiveYieldPct}
        />
        <AllocationMatrix
          weights={simulatedWeights}
          totalValueBase={displayedTotal}
          baseCurrency={baseCurrency}
          isMasked={isMasked}
          title={
            isDirty
              ? "Simulated 4-Pillar Allocation (Sandbox Preview)"
              : "4-Pillar Macro Barbell Allocation Matrix"
          }
        />
      </div>
    </div>
  );
}
