export interface GatekeeperBannerProps {
  status: "RED" | "YELLOW" | "YELLOW-LATE" | "GREEN";
  trancheSchedule: "HOLD" | "STAGE_T1_ONLY" | "V_BOTTOM_40_30_30" | "U_BOTTOM_5X20";
  trancheAuthorized: string;
  zweigState: {
    state: "IDLE" | "ARMED" | "TRIGGERED" | "EXPIRED";
    ema_10: number;
    ema_5: number;
    days_elapsed: number;
  };
  globalLeadingConfirmations?: number;
}

const STATUS_STYLES: Record<
  GatekeeperBannerProps["status"],
  { accent: string; badgeBg: string; label: string }
> = {
  RED: {
    accent: "var(--fo-accent-crimson)",
    badgeBg: "rgba(239, 68, 68, 0.16)",
    label: "RED · HOLD FIRE",
  },
  YELLOW: {
    accent: "var(--fo-accent-amber)",
    badgeBg: "rgba(245, 158, 11, 0.16)",
    label: "YELLOW · CAUTIOUS STAGING",
  },
  "YELLOW-LATE": {
    accent: "var(--fo-accent-gold)",
    badgeBg: "rgba(197, 160, 89, 0.2)",
    label: "YELLOW-LATE · PRE-TURN",
  },
  GREEN: {
    accent: "var(--fo-accent-emerald)",
    badgeBg: "rgba(16, 185, 129, 0.16)",
    label: "GREEN · RELEASE TRANCHES",
  },
};

/**
 * Prop-driven Tactical Deployment Gatekeeper Banner with Zweig 10-Day Countdown Bar.
 * Contains zero threshold constants — strictly renders regime output passed from core-engine or Workbench props.
 */
export function GatekeeperBanner({
  status,
  trancheSchedule,
  trancheAuthorized,
  zweigState,
  globalLeadingConfirmations,
}: GatekeeperBannerProps) {
  const style = STATUS_STYLES[status];
  const clampedDays = Math.max(0, Math.min(10, zweigState.days_elapsed));
  const progressPct = (clampedDays / 10) * 100;

  return (
    <div
      className="fo-surface rounded-lg border p-4 space-y-3 tearsheet-card"
      style={{ borderLeftWidth: "4px", borderLeftColor: style.accent }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="px-2.5 py-1 rounded text-xs font-bold tracking-wide"
            style={{ backgroundColor: style.badgeBg, color: style.accent }}
          >
            {style.label}
          </span>
          <span className="text-xs font-mono fo-text-secondary">
            Schedule: {trancheSchedule}
          </span>
        </div>
        {globalLeadingConfirmations !== undefined && (
          <span className="text-xs fo-text-secondary tabular-nums">
            Global Leading Confirmations: <strong>{globalLeadingConfirmations}/5</strong>
          </span>
        )}
      </div>

      <p className="text-xs fo-text-secondary leading-relaxed">
        {trancheAuthorized}
      </p>

      {/* Zweig 10-Day Breadth Thrust Countdown Bar */}
      <div className="space-y-1.5 pt-1">
        <div className="flex flex-wrap items-center justify-between text-[11px] tabular-nums">
          <span className="font-medium">
            Zweig Breadth Thrust Clock:{" "}
            <strong style={{ color: style.accent }}>{zweigState.state}</strong>
          </span>
          <span className="fo-text-secondary">
            Day {clampedDays}/10 · EMA10: {zweigState.ema_10.toFixed(3)} · EMA5:{" "}
            {zweigState.ema_5.toFixed(3)}
          </span>
        </div>
        <div
          className="w-full h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: "var(--fo-surface-elevated)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: style.accent,
            }}
          />
        </div>
      </div>
    </div>
  );
}
