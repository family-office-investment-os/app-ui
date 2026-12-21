import { describe, expect, it } from "vitest";
import {
  buildPillarRows,
  computeBarbellTiltDeg,
  MAX_BARBELL_TILT_DEG,
  normalizeFourPillars,
  sleevesToFourPillars,
} from "./barbellMath";

describe("<BarbellScale /> Tilt Math", () => {
  it("computes proportional tilt as (Physical Infra % - Monetary Scarcity %)", () => {
    expect(computeBarbellTiltDeg(25, 25)).toBe(0);
    expect(computeBarbellTiltDeg(24.5, 20.0)).toBe(4.5);
    expect(computeBarbellTiltDeg(18.44, 28.85)).toBe(-10); // -10.41 capped at -10
    expect(computeBarbellTiltDeg(19.0, 24.5)).toBe(-5.5);
  });

  it("strictly caps extreme imbalances at ±10 degrees", () => {
    expect(computeBarbellTiltDeg(60, 10)).toBe(MAX_BARBELL_TILT_DEG);
    expect(computeBarbellTiltDeg(5, 45)).toBe(-MAX_BARBELL_TILT_DEG);
  });
});

describe("<AllocationMatrix /> 4-Pillar Normalization", () => {
  it("guarantees normalized 4-pillar weights sum to exactly 100.0% across rounding edge cases", () => {
    const cases = [
      { liquidStagingPct: 33.33, physicalInfraPct: 33.33, monetaryScarcityPct: 33.33, defensiveYieldPct: 0 },
      { liquidStagingPct: 21.78, physicalInfraPct: 18.44, monetaryScarcityPct: 28.85, defensiveYieldPct: 30.94 },
      { liquidStagingPct: 1, physicalInfraPct: 1, monetaryScarcityPct: 1, defensiveYieldPct: 0 },
      { liquidStagingPct: 0, physicalInfraPct: 0, monetaryScarcityPct: 0, defensiveYieldPct: 0 },
    ];

    for (const c of cases) {
      const norm = normalizeFourPillars(c);
      const total = Number(
        (
          norm.liquidStagingPct +
          norm.physicalInfraPct +
          norm.monetaryScarcityPct +
          norm.defensiveYieldPct
        ).toFixed(1),
      );
      expect(total).toBe(100.0);
    }
  });

  it("maps Sheet 06 MacroSleeve weights into 4 pillars summing to 100.0%", () => {
    const pillars = sleevesToFourPillars({
      Liquid_Staging: 21.78,
      Physical_Infrastructure: 18.44,
      Hard_Scarcity: 28.85,
      Defensive_Yield: 18.4,
      Satellite_Growth: 12.54,
    });

    const rows = buildPillarRows(pillars, 114810);
    const totalPct = Number(
      rows.reduce((acc, r) => acc + r.weightPct, 0).toFixed(1),
    );
    expect(rows).toHaveLength(4);
    expect(totalPct).toBe(100.0);
    expect(pillars.liquidStagingPct).toBe(21.8);
    expect(pillars.physicalInfraPct).toBe(18.4);
    expect(pillars.monetaryScarcityPct).toBe(28.9);
    expect(pillars.defensiveYieldPct).toBe(30.9);
  });
});
