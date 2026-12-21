export interface KpiRibbonProps {
  totalAssetsBase: number;
  baseCurrency: string;
  totalReturnPct: number;
  localReturnPct?: number;
  fxReturnPct?: number;
  sharpeRatio: number;
  sortinoRatio: number;
  peakDeltaPct: number;
  isMasked: boolean;
}

export function KpiRibbon({
  totalAssetsBase,
  baseCurrency,
  totalReturnPct,
  localReturnPct,
  fxReturnPct,
  sharpeRatio,
  sortinoRatio,
  peakDeltaPct,
  isMasked,
}: KpiRibbonProps) {
  const formattedAssets = isMasked
    ? "Base-100"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: baseCurrency,
        maximumFractionDigits: 2,
      }).format(totalAssetsBase);

  const returnColor =
    totalReturnPct >= 0 ? "var(--fo-accent-emerald)" : "var(--fo-accent-crimson)";
  const deltaColor =
    peakDeltaPct >= 0 ? "var(--fo-accent-emerald)" : "var(--fo-accent-amber)";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 kpi-container">
      <div className="fo-surface rounded-lg border p-3.5">
        <div className="text-[11px] uppercase tracking-wider fo-text-secondary">
          Total Assets
        </div>
        <div className="text-lg font-bold tabular-nums mt-1">{formattedAssets}</div>
        <div className="text-[11px] fo-text-muted mt-0.5">
          {isMasked ? "Privacy Shield Active" : `Base: ${baseCurrency}`}
        </div>
      </div>

      <div className="fo-surface rounded-lg border p-3.5">
        <div className="text-[11px] uppercase tracking-wider fo-text-secondary">
          Total Return
        </div>
        <div
          className="text-lg font-bold tabular-nums mt-1"
          style={{ color: returnColor }}
        >
          {totalReturnPct >= 0 ? "+" : ""}
          {totalReturnPct.toFixed(2)}%
        </div>
        {localReturnPct !== undefined && fxReturnPct !== undefined ? (
          <div className="text-[11px] fo-text-muted tabular-nums mt-0.5">
            Local {localReturnPct >= 0 ? "+" : ""}
            {localReturnPct.toFixed(2)}% · FX {fxReturnPct >= 0 ? "+" : ""}
            {fxReturnPct.toFixed(2)}%
          </div>
        ) : (
          <div className="text-[11px] fo-text-muted mt-0.5">Base-Currency TWRR</div>
        )}
      </div>

      <div className="fo-surface rounded-lg border p-3.5">
        <div className="text-[11px] uppercase tracking-wider fo-text-secondary">
          Sharpe Ratio
        </div>
        <div
          className="text-lg font-bold tabular-nums mt-1"
          style={{ color: "var(--fo-accent-cobalt)" }}
        >
          {sharpeRatio.toFixed(2)}
        </div>
        <div className="text-[11px] fo-text-muted mt-0.5">Excess Return / σ</div>
      </div>

      <div className="fo-surface rounded-lg border p-3.5">
        <div className="text-[11px] uppercase tracking-wider fo-text-secondary">
          Sortino Ratio
        </div>
        <div
          className="text-lg font-bold tabular-nums mt-1"
          style={{ color: "var(--fo-accent-gold)" }}
        >
          {sortinoRatio.toFixed(2)}
        </div>
        <div className="text-[11px] fo-text-muted mt-0.5">Downside-Adjusted</div>
      </div>

      <div className="fo-surface rounded-lg border p-3.5">
        <div className="text-[11px] uppercase tracking-wider fo-text-secondary">
          Peak Delta
        </div>
        <div
          className="text-lg font-bold tabular-nums mt-1"
          style={{ color: deltaColor }}
        >
          {peakDeltaPct >= 0 ? "+" : ""}
          {peakDeltaPct.toFixed(2)}%
        </div>
        <div className="text-[11px] fo-text-muted mt-0.5">vs. High-Water Mark</div>
      </div>
    </div>
  );
}
