import { buildPillarRows, type FourPillarWeights } from "./barbellMath";

export interface AllocationMatrixProps {
  weights: FourPillarWeights;
  totalValueBase: number;
  baseCurrency: string;
  isMasked: boolean;
  title?: string;
}

/**
 * Clean 4-Pillar Allocation Matrix mathematically guaranteed to sum to 100.0%.
 */
export function AllocationMatrix({
  weights,
  totalValueBase,
  baseCurrency,
  isMasked,
  title = "4-Pillar Macro Barbell Allocation Matrix",
}: AllocationMatrixProps) {
  const rows = buildPillarRows(weights, totalValueBase);
  const totalPct = rows.reduce((acc, r) => acc + r.weightPct, 0);

  const fmtVal = (val: number) =>
    isMasked
      ? "Base-100"
      : new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: baseCurrency,
          maximumFractionDigits: 0,
        }).format(val);

  return (
    <div className="fo-surface rounded-lg border overflow-hidden tearsheet-card">
      <div
        className="px-4 py-3 border-b flex items-center justify-between"
        style={{ borderColor: "var(--fo-border)" }}
      >
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs fo-text-secondary tabular-nums">
          Total: {totalPct.toFixed(1)}%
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
              <th className="px-4 py-2.5">Pillar</th>
              <th className="px-4 py-2.5">Strategic Role</th>
              <th className="px-4 py-2.5 text-right">Value ({baseCurrency})</th>
              <th className="px-4 py-2.5 text-right">Weight %</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b"
                style={{ borderColor: "var(--fo-border)" }}
              >
                <td className="px-4 py-2.5 font-medium">{row.label}</td>
                <td className="px-4 py-2.5 fo-text-secondary">{row.role}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  {fmtVal(row.valueBase)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                  {row.weightPct.toFixed(1)}%
                </td>
              </tr>
            ))}
            <tr
              className="font-bold"
              style={{ backgroundColor: "var(--fo-surface-elevated)" }}
            >
              <td className="px-4 py-2.5" colSpan={2}>
                Consolidated Total
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                {fmtVal(totalValueBase)}
              </td>
              <td
                className="px-4 py-2.5 text-right tabular-nums"
                style={{ color: "var(--fo-accent-gold)" }}
              >
                {totalPct.toFixed(1)}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
