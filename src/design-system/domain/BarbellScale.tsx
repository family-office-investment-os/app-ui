import { computeBarbellTiltDeg } from "./barbellMath";

export interface BarbellScaleProps {
  physicalInfraPct: number;
  monetaryScarcityPct: number;
  liquidStagingPct: number;
  defensiveYieldPct?: number;
}

/**
 * Dynamic SVG Macro Barbell Balance Scale.
 * Beam tilts proportionally to (Physical Infra % - Monetary Scarcity %), capped at ±10°,
 * resting on the Liquid Staging Wall fulcrum.
 */
export function BarbellScale({
  physicalInfraPct,
  monetaryScarcityPct,
  liquidStagingPct,
  defensiveYieldPct,
}: BarbellScaleProps) {
  const tiltDeg = computeBarbellTiltDeg(physicalInfraPct, monetaryScarcityPct);
  // Negative SVG rotation dips the left side (Physical Infra) when Physical Infra > Monetary Scarcity
  const svgRotation = -tiltDeg;

  const balanceLabel =
    Math.abs(tiltDeg) < 1.5
      ? "Balanced Barbell"
      : tiltDeg > 0
        ? `Infra-Weighted (+${tiltDeg.toFixed(1)}°)`
        : `Scarcity-Weighted (${tiltDeg.toFixed(1)}°)`;

  return (
    <div className="fo-surface rounded-lg border p-4 tearsheet-card">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="text-sm font-semibold">Macro Barbell Equilibrium</h3>
          <p className="text-xs fo-text-secondary">
            Physical Infrastructure vs. Monetary Scarcity · Liquid Staging Fulcrum
          </p>
        </div>
        <span
          className="px-2.5 py-1 rounded text-xs font-semibold tabular-nums"
          style={{
            backgroundColor: "var(--fo-badge-bg)",
            color: "var(--fo-accent-gold)",
          }}
        >
          {balanceLabel}
        </span>
      </div>

      <svg
        viewBox="0 0 460 175"
        className="w-full max-w-xl mx-auto h-auto"
        role="img"
        aria-label={`Macro Barbell Scale tilted ${tiltDeg} degrees`}
      >
        {/* Base Foundation */}
        <line
          x1="150"
          y1="156"
          x2="310"
          y2="156"
          stroke="var(--fo-border)"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Fulcrum Triangle (Liquid Staging Wall) */}
        <polygon
          points="230,96 196,154 264,154"
          fill="var(--fo-surface-elevated)"
          stroke="var(--fo-accent-gold)"
          strokeWidth="2"
        />
        <text
          x="230"
          y="133"
          textAnchor="middle"
          fontSize="10"
          fontWeight="700"
          fill="var(--fo-accent-gold)"
          className="tabular-nums"
        >
          {liquidStagingPct.toFixed(1)}%
        </text>
        <text
          x="230"
          y="146"
          textAnchor="middle"
          fontSize="8"
          fill="var(--fo-text-secondary)"
        >
          STAGING WALL
        </text>

        {/* Rotating Balance Beam */}
        <g
          transform={`rotate(${svgRotation} 230 92)`}
          style={{ transition: "transform 300ms ease-out" }}
        >
          {/* Main Beam */}
          <line
            x1="78"
            y1="92"
            x2="382"
            y2="92"
            stroke="var(--fo-text-primary)"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Pivot Pin */}
          <circle
            cx="230"
            cy="92"
            r="6"
            fill="var(--fo-accent-gold)"
            stroke="var(--fo-canvas)"
            strokeWidth="2"
          />

          {/* Left Pan: Physical Infrastructure */}
          <line
            x1="88"
            y1="92"
            x2="88"
            y2="64"
            stroke="var(--fo-accent-cobalt)"
            strokeWidth="2"
          />
          <rect
            x="24"
            y="24"
            width="128"
            height="42"
            rx="6"
            fill="var(--fo-surface-elevated)"
            stroke="var(--fo-accent-cobalt)"
            strokeWidth="1.75"
          />
          <text
            x="88"
            y="41"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill="var(--fo-text-secondary)"
          >
            PHYSICAL INFRA
          </text>
          <text
            x="88"
            y="57"
            textAnchor="middle"
            fontSize="13"
            fontWeight="700"
            fill="var(--fo-accent-cobalt)"
            className="tabular-nums"
          >
            {physicalInfraPct.toFixed(1)}%
          </text>

          {/* Right Pan: Monetary Scarcity */}
          <line
            x1="372"
            y1="92"
            x2="372"
            y2="64"
            stroke="var(--fo-accent-gold)"
            strokeWidth="2"
          />
          <rect
            x="308"
            y="24"
            width="128"
            height="42"
            rx="6"
            fill="var(--fo-surface-elevated)"
            stroke="var(--fo-accent-gold)"
            strokeWidth="1.75"
          />
          <text
            x="372"
            y="41"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill="var(--fo-text-secondary)"
          >
            MONETARY SCARCITY
          </text>
          <text
            x="372"
            y="57"
            textAnchor="middle"
            fontSize="13"
            fontWeight="700"
            fill="var(--fo-accent-gold)"
            className="tabular-nums"
          >
            {monetaryScarcityPct.toFixed(1)}%
          </text>
        </g>
      </svg>

      {defensiveYieldPct !== undefined && (
        <div className="mt-2 pt-2 border-t text-xs flex items-center justify-between fo-text-secondary" style={{ borderColor: "var(--fo-border)" }}>
          <span>Defensive Yield &amp; Satellite Growth Counterweight</span>
          <strong className="tabular-nums" style={{ color: "var(--fo-accent-emerald)" }}>
            {defensiveYieldPct.toFixed(1)}%
          </strong>
        </div>
      )}
    </div>
  );
}
