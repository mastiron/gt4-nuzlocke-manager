import type { CatalogCar, GameEvent, GarageCar, TireCompound } from './types';
import {
  estimateASpecScore,
  getEffectiveDrivetrain,
  getEffectiveHp,
  getEffectiveWeightKg,
} from './raceEngineer';
import { partStatus } from './upgradeCatalog';

/**
 * Upgrade & setup advisor.
 *
 * Honesty rules: opponent figures are the dataset's typical, unverified
 * averages; upgrade effects are labelled estimate ranges, not exact GT4
 * values (they vary per car). Setup values are community starting points
 * (GTPlanet tuning guides, cited in CREDITS.md), to test in game.
 * A-Spec projections reuse the same empirical estimator as the analysis,
 * so "points after upgrades" is consistent with the headline estimate.
 */

export type Competitiveness = 'competitive' | 'borderline' | 'not-competitive' | 'unknown';

export interface UpgradeStep {
  code: string;
  /** Estimated HP multiplier range applied by this step. */
  hpMultiplier: [number, number];
  /** Estimated weight multiplier range applied by this step. */
  weightMultiplier: [number, number];
  /** True when the part does not change HP/weight (lap time only). */
  lapTimeOnly: boolean;
  projectedHp: number;
  projectedWeightKg: number;
  projectedASpec: number | null;
  dropsBelowTarget: boolean;
}

export interface SetupAdvice {
  code: string;
  value: string;
}

export interface UpgradeAdvice {
  verdict: Competitiveness;
  playerKgPerHp: number | null;
  opponentKgPerHp: number | null;
  /** player kg/HP divided by opponent kg/HP (>1 = slower on paper). */
  pwrRatio: number | null;
  needsSurfaceTires: boolean;
  steps: UpgradeStep[];
  /** First step index where projected points fall below target, if any. */
  belowTargetFromStep: number | null;
  setup: SetupAdvice[];
}

const TIRE_LADDER: TireCompound[] = [
  'N1_Economy', 'N2_Comfort', 'N3_Street',
  'S1_SportsHard', 'S2_SportsMedium', 'S3_SportsSoft',
  'R1_RacingSuperHard', 'R2_RacingHard', 'R3_RacingMedium',
  'R4_RacingSoft', 'R5_Qualifying',
];

function nextTire(current: TireCompound, surface: GameEvent['surface']): TireCompound | null {
  if (surface === 'Dirt') return current === 'Dirt' ? null : 'Dirt';
  if (surface === 'Snow') return current === 'Snow' ? null : 'Snow';
  const i = TIRE_LADDER.indexOf(current);
  if (i < 0) return 'S1_SportsHard';
  return i < TIRE_LADDER.length - 1 ? TIRE_LADDER[i + 1] : null;
}

export function adviseUpgrades(params: {
  garageCar: GarageCar;
  catalogCar: CatalogCar;
  event: GameEvent;
  targetASpecPoints?: number;
  locale?: 'en' | 'it';
}): UpgradeAdvice {
  const { garageCar, catalogCar, event } = params;
  const target = params.targetASpecPoints ?? 100;
  const hp = getEffectiveHp(garageCar, catalogCar);
  const kg = getEffectiveWeightKg(garageCar, catalogCar);
  const oppHp = event.typicalOpponentHp;
  const oppKg = event.typicalOpponentWeightKg;
  const drivetrain = getEffectiveDrivetrain(garageCar, catalogCar);
  const surface = event.surface;
  const needsSurfaceTires =
    (surface === 'Dirt' && garageCar.frontTire !== 'Dirt') ||
    (surface === 'Snow' && garageCar.frontTire !== 'Snow');

  const playerKgPerHp = hp && kg ? Number((kg / hp).toFixed(2)) : null;
  const opponentKgPerHp = oppHp && oppKg ? Number((oppKg / oppHp).toFixed(2)) : null;
  const pwrRatio =
    playerKgPerHp !== null && opponentKgPerHp !== null
      ? Number((playerKgPerHp / opponentKgPerHp).toFixed(3))
      : null;

  let verdict: Competitiveness = 'unknown';
  if (pwrRatio !== null && hp !== null && oppHp !== null) {
    const hpRatio = hp / oppHp;
    if (needsSurfaceTires || pwrRatio > 1.08 || hpRatio < 0.82) verdict = 'not-competitive';
    else if (pwrRatio > 1.0 || hpRatio < 0.92) verdict = 'borderline';
    else verdict = 'competitive';
  }

  // Ordered plan: grip and weight first (best lap-time per A-Spec point),
  // then mild power, then big power. Lap-time-only parts are listed when
  // they matter for the surface/drivetrain, with no HP/weight change.
  interface RawStep {
    code: string;
    hpMultiplier: [number, number];
    weightMultiplier: [number, number];
    lapTimeOnly: boolean;
    tire?: TireCompound;
  }
  const raw: RawStep[] = [];
  const tire = nextTire(garageCar.frontTire, surface);
  if (tire) {
    raw.push({
      code: needsSurfaceTires ? 'surfaceTires' : 'tires',
      hpMultiplier: [1, 1],
      weightMultiplier: [1, 1],
      lapTimeOnly: true,
      tire,
    });
  }
  if (garageCar.upgrades.weightReductionStage < 1) {
    raw.push({ code: 'weight1', hpMultiplier: [1, 1], weightMultiplier: [0.96, 0.98], lapTimeOnly: false });
  }
  if (!garageCar.upgrades.ecuChip || garageCar.upgrades.exhaust === 'stock' || !garageCar.upgrades.intake) {
    raw.push({ code: 'ecuExhaust', hpMultiplier: [1.04, 1.08], weightMultiplier: [1, 1], lapTimeOnly: false });
  }
  if (!garageCar.upgrades.suspension) {
    raw.push({ code: 'suspension', hpMultiplier: [1, 1], weightMultiplier: [1, 1], lapTimeOnly: true });
  }
  if (!garageCar.upgrades.customTransmission) {
    raw.push({ code: 'transmission', hpMultiplier: [1, 1], weightMultiplier: [1, 1], lapTimeOnly: true });
  }
  if (garageCar.upgrades.weightReductionStage < 2) {
    raw.push({ code: 'weight2', hpMultiplier: [1, 1], weightMultiplier: [0.95, 0.97], lapTimeOnly: false });
  }
  if (garageCar.upgrades.engineStage < 1) {
    raw.push({ code: 'engine1', hpMultiplier: [1.07, 1.12], weightMultiplier: [1, 1], lapTimeOnly: false });
  }
  raw.push({ code: 'brakesLsdClutch', hpMultiplier: [1, 1], weightMultiplier: [1, 1], lapTimeOnly: true });
  if (!garageCar.upgrades.turboOrSupercharger && !(garageCar.upgrades.turboStage ?? 0) && !garageCar.upgrades.supercharger && catalogCar.aspiration === 'NA') {
    raw.push({ code: 'turbo', hpMultiplier: [1.25, 1.45], weightMultiplier: [1, 1], lapTimeOnly: false });
  }
  if (!garageCar.upgrades.nitrous) {
    raw.push({ code: 'nitrous', hpMultiplier: [1, 1], weightMultiplier: [1, 1], lapTimeOnly: true });
  }

  // Drop steps for parts this car cannot take or already has as standard.
  const stepPart: Record<string, string> = {
    weight1: 'weight', weight2: 'weight', ecuExhaust: 'ecu', suspension: 'suspension',
    transmission: 'transmission', engine1: 'engine', brakesLsdClutch: 'brakes',
    turbo: 'turbo', nitrous: 'nitrous',
  };
  const eligibleRaw = raw.filter((s) => {
    const pid = stepPart[s.code];
    if (!pid) return true;
    const st = partStatus(pid, catalogCar, garageCar);
    return st === 'available' || st === 'verify';
  });

  const steps: UpgradeStep[] = [];
  let curHp = hp ?? 0;
  let curKg = kg ?? 0;
  let curTire = garageCar.frontTire;
  let belowTargetFromStep: number | null = null;
  // Stop adding power/weight steps once paper pace matches the field;
  // lap-time-only steps before that point stay in the plan.
  for (const step of eligibleRaw) {
    const midHp = (step.hpMultiplier[0] + step.hpMultiplier[1]) / 2;
    const midKg = (step.weightMultiplier[0] + step.weightMultiplier[1]) / 2;
    curHp = Math.round(curHp * midHp);
    curKg = Math.round(curKg * midKg);
    if (step.tire) curTire = step.tire;
    const projectedASpec =
      hp !== null && kg !== null && oppHp !== null && oppKg !== null
        ? estimateASpecScore({
            playerHp: curHp,
            playerWeightKg: curKg,
            playerFrontTire: curTire,
            playerDownforce: garageCar.downforceLevel,
            opponentHp: oppHp,
            opponentWeightKg: oppKg,
            opponentTire: event.typicalOpponentTire ?? 'S1_SportsHard',
          })
        : null;
    const drops = projectedASpec !== null && projectedASpec < target;
    if (drops && belowTargetFromStep === null) belowTargetFromStep = steps.length;
    steps.push({
      code: step.code,
      hpMultiplier: step.hpMultiplier,
      weightMultiplier: step.weightMultiplier,
      lapTimeOnly: step.lapTimeOnly,
      projectedHp: curHp,
      projectedWeightKg: curKg,
      projectedASpec,
      dropsBelowTarget: drops,
    });
    const ratio =
      opponentKgPerHp !== null && curHp > 0 ? curKg / curHp / opponentKgPerHp : null;
    if (verdict === 'competitive') break;
    if (ratio !== null && ratio <= 1.0 && !step.lapTimeOnly) break;
    if (drops) break;
  }

  return {
    verdict,
    playerKgPerHp,
    opponentKgPerHp,
    pwrRatio,
    needsSurfaceTires,
    steps: verdict === 'competitive' ? steps.slice(0, 2) : steps,
    belowTargetFromStep,
    setup: setupAdvice(drivetrain, surface, kg, params.locale ?? 'en'),
  };
}

/**
 * Starting-point setup by drivetrain/surface. Values synthesised from
 * GTPlanet community tuning guides (see CREDITS.md): ~40mm drop, camber
 * front 2.5-3.5 / rear 1.0-2.0 on tarmac, soft bound / firmer rebound,
 * toe near zero, short gearing for rally. Test in game, adjust by feel.
 */
export function setupAdvice(
  drivetrain: string,
  surface: GameEvent['surface'],
  weightKg: number | null,
  locale: 'en' | 'it' = 'en',
): SetupAdvice[] {
  const it = locale === 'it';
  const rally = surface === 'Dirt' || surface === 'Snow';
  const light = weightKg !== null && weightKg < 1000;
  if (rally) {
    return [
      { code: 'tires', value: surface === 'Snow' ? (it ? 'Neve' : 'Snow') : (it ? 'Terra' : 'Dirt') },
      { code: 'rideHeight', value: it ? 'Alta (+20-40 mm vs asfalto)' : 'high (+20-40 mm vs tarmac)' },
      { code: 'springs', value: light ? 'F 4.5-6.0 / R 3.0-4.5 kg/mm' : 'F 6.0-8.0 / R 4.5-6.5 kg/mm' },
      { code: 'dampers', value: it ? 'Compressione 2-3 / Estensione 4-6' : 'Bound 2-3 / Rebound 4-6' },
      { code: 'camber', value: 'F 1.0-1.5 / R 0.5-1.0' },
      { code: 'toe', value: it ? 'F 0 / R 0..+0.5 (rotazione)' : 'F 0 / R 0..+0.5 (rotation)' },
      { code: 'stabilizers', value: it ? '1-2 / 1-2 (morbide)' : '1-2 / 1-2 (soft)' },
      { code: 'gearing', value: it ? 'Corti: autoset basso, max ~180-200 km/h' : 'Short: low autoset, top speed ~180-200 km/h' },
      { code: 'lsd', value: drivetrain === 'FF'
          ? (it ? 'Iniziale 5 / Accel. 25-35 / Decel. 5-10' : 'Initial 5 / Accel 25-35 / Decel 5-10')
          : (it ? 'Iniziale 5-10 / Accel. 30-40 / Decel. 10-15' : 'Initial 5-10 / Accel 30-40 / Decel 10-15') },
      { code: 'brakes', value: it ? '3 / 3, alza finché blocca' : '3 / 3, raise until lock-up' },
    ];
  }
  const byDrive: Record<string, Partial<Record<string, string>>> = {
    FF: {
      springs: light ? 'F 6.5-8.5 / R 3.0-5.5 kg/mm' : 'F 8.5-10.5 / R 5.5-7.5 kg/mm',
      camber: 'F 2.5-3.5 / R 1.0-1.5',
      toe: it ? 'F -0.5..0 / R +0.5..+1.0 (rotazione)' : 'F -0.5..0 / R +0.5..+1.0 (rotation)',
      stabilizers: it ? 'F 2-3 / R 4-6 (post. rigida)' : 'F 2-3 / R 4-6 (stiffer rear)',
      lsd: it ? 'Iniziale 5 / Accel. 25-35 / Decel. 5-10' : 'Initial 5 / Accel 25-35 / Decel 5-10',
    },
    FR: {
      springs: light ? 'F 6.0-8.0 / R 4.5-6.5 kg/mm' : 'F 8.0-11.0 / R 6.0-9.0 kg/mm',
      camber: 'F 2.5-3.0 / R 1.5-2.0',
      toe: it ? 'F 0 / R +0.5 (stabilità)' : 'F 0 / R +0.5 (stability)',
      stabilizers: 'F 3-4 / R 2-3',
      lsd: it ? 'Iniziale 5-10 / Accel. 30-40 / Decel. 10-15' : 'Initial 5-10 / Accel 30-40 / Decel 10-15',
    },
    MR: {
      springs: light ? 'F 5.5-7.5 / R 7.0-9.0 kg/mm' : 'F 7.0-9.0 / R 9.0-12.0 kg/mm',
      camber: 'F 2.0-2.5 / R 1.5-2.0',
      toe: it ? 'F 0 / R +1.0..+1.5 (calma il retrotreno)' : 'F 0 / R +1.0..+1.5 (calm rear)',
      stabilizers: 'F 3-4 / R 2-3',
      lsd: it ? 'Iniziale 10 / Accel. 30-40 / Decel. 15-20' : 'Initial 10 / Accel 30-40 / Decel 15-20',
    },
    '4WD': {
      springs: light ? 'F 6.5-8.5 / R 5.0-7.0 kg/mm' : 'F 8.5-11.0 / R 7.0-9.5 kg/mm',
      camber: 'F 2.5-3.0 / R 1.0-1.5',
      toe: 'F -0.5..0 / R +0.5',
      stabilizers: it ? 'F 2-3 / R 4-5 (meno sottosterzo)' : 'F 2-3 / R 4-5 (less understeer)',
      lsd: it ? 'Ant. leggero, post. accel. 30-40; VCD 25-35% ant.' : 'Front mild, rear accel 30-40; VCD 25-35% front',
    },
  };
  const d = byDrive[drivetrain] ?? byDrive.FR;
  return [
    { code: 'rideHeight', value: it ? 'Stock -40 mm (o min +10-15 mm)' : 'Stock -40 mm (or min +10-15 mm)' },
    { code: 'springs', value: d.springs ?? '' },
    { code: 'dampers', value: it ? 'Ant. compr. 3 / est. 6, post. compr. 2-3 / est. 4-6' : 'Front bound 3 / rebound 6, rear bound 2-3 / rebound 4-6' },
    { code: 'camber', value: d.camber ?? '' },
    { code: 'toe', value: d.toe ?? '' },
    { code: 'stabilizers', value: d.stabilizers ?? '' },
    { code: 'gearing', value: it ? 'Autoset: ultima marcia al limite in frenata; finale +0.1-0.3 sui circuiti corti' : 'Autoset: top gear at limit at braking point; final +0.1-0.3 on tight tracks' },
    { code: 'lsd', value: d.lsd ?? '' },
    { code: 'brakes', value: it ? '3 / 3, alza finché blocca; post. +1 per ruotare' : '3 / 3, raise until lock-up; rear +1 to rotate' },
    { code: 'aids', value: it ? 'ASM 0/0, TCS 0-1 (FF/4WD) o 1-2 (FR/MR potenti)' : 'ASM 0/0, TCS 0-1 (FF/4WD) or 1-2 (powerful FR/MR)' },
  ];
}
