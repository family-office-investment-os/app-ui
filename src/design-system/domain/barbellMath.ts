import type { MacroSleeve } from "../../types/models";

export interface FourPillarWeights {
  liquidStagingPct: number;
  physicalInfraPct: number;
  monetaryScarcityPct: number;
  defensiveYieldPct: number;
}

export interface PillarRow {
  id: keyof FourPillarWeights;
  label: string;
  weightPct: number;
  valueBase: number;
  role: string;
}

export const MAX_BARBELL_TILT_DEG = 10;

/**
 * Computes the SVG balance-scale beam tilt in degrees.
 * Proportional to (Physical Infra % - Monetary Scarcity %), strictly capped at ±10°.
 * Negative tilt leans left (Physical Infrastructure heavier); positive leans right (Monetary Scarcity heavier)
 * OR direct signed diff: positive when Physical Infra > Monetary Scarcity.
 */
export function computeBarbellTiltDeg(
  physicalInfraPct: number,
  monetaryScarcityPct: number,
): number {
  const rawDiff = physicalInfraPct - monetaryScarcityPct;
  const clamped = Math.max(
    -MAX_BARBELL_TILT_DEG,
    Math.min(MAX_BARBELL_TILT_DEG, rawDiff),
  );
  return Number(clamped.toFixed(2));
}

/**
 * Normalizes any 4 non-negative pillar inputs so their rounded 1-decimal weights
 * are mathematically guaranteed to sum to exactly 100.0%.
 */
export function normalizeFourPillars(
  input: FourPillarWeights,
): FourPillarWeights {
  const safe = {
    liquidStagingPct: Math.max(0, input.liquidStagingPct),
    physicalInfraPct: Math.max(0, input.physicalInfraPct),
    monetaryScarcityPct: Math.max(0, input.monetaryScarcityPct),
    defensiveYieldPct: Math.max(0, input.defensiveYieldPct),
  };

  const sum =
    safe.liquidStagingPct +
    safe.physicalInfraPct +
    safe.monetaryScarcityPct +
    safe.defensiveYieldPct;

  if (sum <= 0) {
    return {
      liquidStagingPct: 25.0,
      physicalInfraPct: 25.0,
      monetaryScarcityPct: 25.0,
      defensiveYieldPct: 25.0,
    };
  }

  const keys: (keyof FourPillarWeights)[] = [
    "liquidStagingPct",
    "physicalInfraPct",
    "monetaryScarcityPct",
    "defensiveYieldPct",
  ];

  // Largest-remainder rounding in tenths of a percent (total = 1000 tenths = 100.0%)
  const exactTenths = keys.map((k) => (safe[k] / sum) * 1000);
  const floored = exactTenths.map((v) => Math.floor(v));
  let remainder = 1000 - floored.reduce((acc, v) => acc + v, 0);

  const remainders = exactTenths
    .map((v, idx) => ({ idx, frac: v - floored[idx]! }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    const target = remainders[i % remainders.length]!;
    floored[target.idx] = floored[target.idx]! + 1;
  }

  return {
    liquidStagingPct: Number((floored[0]! / 10).toFixed(1)),
    physicalInfraPct: Number((floored[1]! / 10).toFixed(1)),
    monetaryScarcityPct: Number((floored[2]! / 10).toFixed(1)),
    defensiveYieldPct: Number((floored[3]! / 10).toFixed(1)),
  };
}

/**
 * Maps core-engine 5 MacroSleeve weights into the 4 Macro Barbell pillars
 * (combining Defensive_Yield + Satellite_Growth into the Defensive Yield & Growth pillar).
 */
export function sleevesToFourPillars(
  sleeves: Record<MacroSleeve, number>,
): FourPillarWeights {
  return normalizeFourPillars({
    liquidStagingPct: sleeves.Liquid_Staging ?? 0,
    physicalInfraPct: sleeves.Physical_Infrastructure ?? 0,
    monetaryScarcityPct: sleeves.Hard_Scarcity ?? 0,
    defensiveYieldPct:
      (sleeves.Defensive_Yield ?? 0) + (sleeves.Satellite_Growth ?? 0),
  });
}

/**
 * Builds the 4-row AllocationMatrix dataset with guaranteed 100.0% weight sum.
 */
export function buildPillarRows(
  rawWeights: FourPillarWeights,
  totalValueBase: number,
): PillarRow[] {
  const norm = normalizeFourPillars(rawWeights);
  return [
    {
      id: "liquidStagingPct",
      label: "Liquid Staging Wall & Reserves",
      weightPct: norm.liquidStagingPct,
      valueBase: (totalValueBase * norm.liquidStagingPct) / 100,
      role: "Dry Powder & Capital Call Fulcrum",
    },
    {
      id: "physicalInfraPct",
      label: "Physical Infrastructure & Bottlenecks",
      weightPct: norm.physicalInfraPct,
      valueBase: (totalValueBase * norm.physicalInfraPct) / 100,
      role: "Real-Asset Inflation & Grid Hedge",
    },
    {
      id: "monetaryScarcityPct",
      label: "Monetary Scarcity & Hard Assets",
      weightPct: norm.monetaryScarcityPct,
      valueBase: (totalValueBase * norm.monetaryScarcityPct) / 100,
      role: "Sovereign Debasement Defense",
    },
    {
      id: "defensiveYieldPct",
      label: "Defensive Yield & Satellite Growth",
      weightPct: norm.defensiveYieldPct,
      valueBase: (totalValueBase * norm.defensiveYieldPct) / 100,
      role: "Cash-Flow Floor & Compounding",
    },
  ];
}
