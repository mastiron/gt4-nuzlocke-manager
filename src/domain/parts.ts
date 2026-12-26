import type { CatalogCar, GarageCar } from './types';

/**
 * Installed-parts effects.
 *
 * Honesty rules: GT4 part effects vary per car and the catalog has no
 * verified per-part values, so multipliers below are labelled estimate
 * ranges (same ranges the upgrade advisor projects with). The midpoint
 * drives the effective HP/weight used for A-Spec estimates; the range is
 * shown in the garage so the user sees it is an estimate, and a manual
 * in-game override always wins over the estimate.
 */

export interface EffectiveSpecs {
  stockHp: number | null;
  stockWeightKg: number | null;
  /** HP from installed parts (estimate), before manual override. */
  partsHp: number | null;
  partsHpRange: [number, number] | null;
  partsWeightKg: number | null;
  partsWeightRange: [number, number] | null;
  /** Values actually used everywhere (manual override wins). */
  effectiveHp: number | null;
  effectiveWeightKg: number | null;
  kgPerHp: number | null;
  hpMultiplier: [number, number];
  weightMultiplier: [number, number];
  manualOverride: boolean;
  /** Torque: only from a user-entered in-game value, scaled by parts. */
  torqueNm: number | null;
  torqueRangeNm: [number, number] | null;
  torqueEstimated: boolean;
  installedPartCodes: string[];
}

const ENGINE_STAGE: Record<number, [number, number]> = {
  1: [1.05, 1.1],
  2: [1.12, 1.2],
  3: [1.2, 1.32],
};
const TURBO_STAGE: Record<number, [number, number]> = {
  1: [1.15, 1.25],
  2: [1.28, 1.42],
  3: [1.42, 1.6],
  4: [1.6, 1.85],
  5: [1.6, 1.85],
};
const EXHAUST: Record<string, [number, number]> = {
  sports: [1.01, 1.03],
  semi: [1.03, 1.05],
  racing: [1.04, 1.07],
};
const WEIGHT_STAGE: Record<number, [number, number]> = {
  1: [0.96, 0.98],
  2: [0.93, 0.95],
  3: [0.89, 0.92],
};

function mul(a: [number, number], b: [number, number]): [number, number] {
  return [a[0] * b[0], a[1] * b[1]];
}
const mid = (r: [number, number]) => (r[0] + r[1]) / 2;

export function partMultipliers(car: GarageCar): {
  hp: [number, number];
  weight: [number, number];
  codes: string[];
} {
  const u = car.upgrades;
  let hp: [number, number] = [1, 1];
  let weight: [number, number] = [1, 1];
  const codes: string[] = [];
  if (u.engineStage > 0) { hp = mul(hp, ENGINE_STAGE[u.engineStage]); codes.push(`engine${u.engineStage}`); }
  if (u.ecuChip) { hp = mul(hp, [1.03, 1.05]); codes.push('ecu'); }
  if (u.exhaust !== 'stock') { hp = mul(hp, EXHAUST[u.exhaust]); codes.push(`exhaust-${u.exhaust}`); }
  if (u.intake) { hp = mul(hp, [1.02, 1.04]); codes.push('intake'); }
  const turboStage = u.turboStage ?? (u.turboOrSupercharger ? 2 : 0);
  if (turboStage > 0) { hp = mul(hp, TURBO_STAGE[turboStage]); codes.push(`turbo${turboStage}`); }
  if (u.supercharger) { hp = mul(hp, [1.2, 1.35]); codes.push('supercharger'); }
  if (u.intercooler && u.intercooler !== 'stock' && turboStage > 0) {
    hp = mul(hp, u.intercooler === 'racing' ? [1.03, 1.05] : [1.01, 1.03]);
    codes.push(`intercooler-${u.intercooler}`);
  }
  if (u.weightReductionStage > 0) {
    weight = mul(weight, WEIGHT_STAGE[u.weightReductionStage]);
    codes.push(`weight${u.weightReductionStage}`);
  }
  if (u.portPolish) { hp = mul(hp, [1.01, 1.03]); codes.push('portPolish'); }
  if (u.engineBalancing) { hp = mul(hp, [1.01, 1.02]); codes.push('engineBalancing'); }
  if (u.displacementUp) { hp = mul(hp, [1.03, 1.08]); codes.push('displacementUp'); }
  if (u.brakes) codes.push('brakes');
  if (u.brakeController) codes.push('brakeController');
  if (u.carbonDriveshaft) codes.push('carbonDriveshaft');
  if (u.rollCage) codes.push('rollCage');
  if (u.rigidity) codes.push('rigidity');
  if (u.vcdController) codes.push('vcd');
  if (u.suspension) codes.push('suspension');
  if (u.customTransmission) codes.push('transmission');
  if (u.lsd && u.lsd !== 'stock') codes.push(`lsd-${u.lsd}`);
  if ((u.clutchStage ?? 0) > 0) codes.push(`clutch${u.clutchStage}`);
  if ((u.flywheelStage ?? 0) > 0) codes.push(`flywheel${u.flywheelStage}`);
  if (u.nitrous) codes.push('nitrous');
  if (u.wingDownforce) codes.push('wing');
  if (u.awdSwapSpecII) codes.push('awdSwap');
  return { hp, weight, codes };
}

export function computeEffectiveSpecs(car: GarageCar, catalogCar: CatalogCar): EffectiveSpecs {
  const { hp: hpMul, weight: kgMul, codes } = partMultipliers(car);
  const stockHp = catalogCar.baseHp;
  const stockWeightKg = catalogCar.baseWeightKg;
  const partsHp = stockHp !== null ? Math.round(stockHp * mid(hpMul)) : null;
  const partsHpRange: [number, number] | null =
    stockHp !== null ? [Math.round(stockHp * hpMul[0]), Math.round(stockHp * hpMul[1])] : null;
  const partsWeightKg = stockWeightKg !== null ? Math.round(stockWeightKg * mid(kgMul)) : null;
  const partsWeightRange: [number, number] | null =
    stockWeightKg !== null
      ? [Math.round(stockWeightKg * kgMul[0]), Math.round(stockWeightKg * kgMul[1])]
      : null;

  // Manual override: explicit flag, or legacy data where the stored value
  // differs from catalog stock (user typed it in game).
  const manualOverride =
    car.specsManualOverride ??
    ((car.currentHp !== null && stockHp !== null && car.currentHp !== stockHp) ||
      (car.currentWeightKg !== null &&
        stockWeightKg !== null &&
        car.currentWeightKg !== stockWeightKg));

  const effectiveHp = manualOverride && car.currentHp !== null ? car.currentHp : partsHp ?? car.currentHp;
  const effectiveWeightKg =
    manualOverride && car.currentWeightKg !== null
      ? car.currentWeightKg
      : partsWeightKg ?? car.currentWeightKg;

  // Torque has no catalog source: never invent it. If the user entered the
  // in-game stock torque, scale it by the parts HP multiplier as an estimate.
  const baseTorque = car.currentTorqueNm ?? null;
  const torqueNm = baseTorque !== null ? Math.round(baseTorque * mid(hpMul)) : null;
  const torqueRangeNm: [number, number] | null =
    baseTorque !== null
      ? [Math.round(baseTorque * hpMul[0]), Math.round(baseTorque * hpMul[1])]
      : null;

  return {
    stockHp,
    stockWeightKg,
    partsHp,
    partsHpRange,
    partsWeightKg,
    partsWeightRange,
    effectiveHp,
    effectiveWeightKg,
    kgPerHp:
      effectiveHp !== null && effectiveWeightKg !== null && effectiveHp > 0
        ? Number((effectiveWeightKg / effectiveHp).toFixed(2))
        : null,
    hpMultiplier: hpMul,
    weightMultiplier: kgMul,
    manualOverride,
    torqueNm,
    torqueRangeNm,
    torqueEstimated: baseTorque !== null && (hpMul[0] !== 1 || hpMul[1] !== 1),
    installedPartCodes: codes,
  };
}
