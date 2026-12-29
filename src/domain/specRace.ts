import { computeEffectiveSpecs } from './parts';
import { analyzeCarForEvent, estimateASpecScore } from './raceEngineer';
import type {
  CatalogCar,
  GameEvent,
  GarageCar,
  SpecRaceLogEntry,
  TireCompound,
} from './types';
import type { Locale } from '../i18n/messages';

/**
 * Spec Race (v1.5.0): iRacing-style spec/fixed racing inside GT4.
 *
 * Honest limit: GT4 has no ballast and no power limiter, so the game
 * itself cannot equalise different cars. Levelling here is done by the
 * app: pick cars whose effective kg/HP already sits inside a declared
 * band around the target, and restrict tuning to suspension,
 * transmission, LSD, brakes and one mandatory tire compound for all.
 * Engine/power/weight/aero parts are forbidden; anything already
 * installed is flagged non-compliant instead of silently ignored.
 */

/** Declared BoP band: within ±10% of the target kg/HP counts as level. */
export const SPEC_BAND = 0.1;

export type SpecPartCode =
  | 'suspension'
  | 'transmission'
  | 'lsd'
  | 'brakes'
  | 'brakeController'
  | 'vcd'
  | 'engine'
  | 'turbo'
  | 'supercharger'
  | 'ecu'
  | 'intake'
  | 'exhaust'
  | 'intercooler'
  | 'weightReduction'
  | 'nitrous'
  | 'wing'
  | 'awdSwap'
  | 'portPolish'
  | 'engineBalancing'
  | 'displacementUp'
  | 'clutch'
  | 'flywheel'
  | 'carbonDriveshaft'
  | 'rollCage'
  | 'rigidity';

export interface SpecCompliance {
  compliant: boolean;
  /** Allowed parts already installed. */
  allowedInstalled: SpecPartCode[];
  /** Forbidden parts already installed: remove/ignore to be compliant. */
  forbiddenInstalled: SpecPartCode[];
  /** Allowed parts not installed yet, recommended to fit. */
  allowedMissing: SpecPartCode[];
  tireOk: boolean;
}

export function evaluateSpecCompliance(
  car: GarageCar,
  requiredTire: TireCompound,
): SpecCompliance {
  const u = car.upgrades;
  const allowedInstalled: SpecPartCode[] = [];
  const forbiddenInstalled: SpecPartCode[] = [];

  const suspensionLevel = u.suspensionLevel ?? (u.suspension ? 'full' : 'stock');
  if (suspensionLevel !== 'stock' || u.suspension) allowedInstalled.push('suspension');
  const transmissionLevel =
    u.transmissionLevel ?? (u.customTransmission ? 'full' : 'stock');
  if (transmissionLevel !== 'stock' || u.customTransmission)
    allowedInstalled.push('transmission');
  if (u.lsd && u.lsd !== 'stock') allowedInstalled.push('lsd');
  if (u.brakes) allowedInstalled.push('brakes');
  if (u.brakeController) allowedInstalled.push('brakeController');
  if (u.vcdController) allowedInstalled.push('vcd');

  if (u.engineStage > 0) forbiddenInstalled.push('engine');
  const turboStage = u.turboStage ?? (u.turboOrSupercharger ? 2 : 0);
  if (turboStage > 0) forbiddenInstalled.push('turbo');
  if (u.supercharger) forbiddenInstalled.push('supercharger');
  if (u.ecuChip) forbiddenInstalled.push('ecu');
  if (u.intake) forbiddenInstalled.push('intake');
  if (u.exhaust !== 'stock') forbiddenInstalled.push('exhaust');
  if (u.intercooler && u.intercooler !== 'stock')
    forbiddenInstalled.push('intercooler');
  if (u.weightReductionStage > 0) forbiddenInstalled.push('weightReduction');
  if (u.nitrous) forbiddenInstalled.push('nitrous');
  if (u.wingDownforce) forbiddenInstalled.push('wing');
  if (u.awdSwapSpecII) forbiddenInstalled.push('awdSwap');
  if (u.portPolish) forbiddenInstalled.push('portPolish');
  if (u.engineBalancing) forbiddenInstalled.push('engineBalancing');
  if (u.displacementUp) forbiddenInstalled.push('displacementUp');
  if ((u.clutchStage ?? 0) > 0) forbiddenInstalled.push('clutch');
  if ((u.flywheelStage ?? 0) > 0) forbiddenInstalled.push('flywheel');
  if (u.carbonDriveshaft) forbiddenInstalled.push('carbonDriveshaft');
  if (u.rollCage) forbiddenInstalled.push('rollCage');
  if (u.rigidity) forbiddenInstalled.push('rigidity');

  const recommended: SpecPartCode[] = ['suspension', 'transmission', 'lsd', 'brakes'];
  const allowedMissing = recommended.filter((c) => !allowedInstalled.includes(c));
  const tireOk = car.frontTire === requiredTire && car.rearTire === requiredTire;

  return {
    compliant: forbiddenInstalled.length === 0 && tireOk,
    allowedInstalled,
    forbiddenInstalled,
    allowedMissing,
    tireOk,
  };
}

/** Target kg/HP from an event's typical opponent, when the dataset has it. */
export function eventTargetKgPerHp(event: GameEvent): number | null {
  if (!event.typicalOpponentHp || !event.typicalOpponentWeightKg) return null;
  return Number((event.typicalOpponentWeightKg / event.typicalOpponentHp).toFixed(2));
}

export interface SpecGarageEntry {
  garageCar: GarageCar;
  catalogCar: CatalogCar;
  kgPerHp: number | null;
  /** Signed % distance from target: negative = faster (lower kg/HP). */
  deltaPct: number | null;
  inBand: boolean;
  estimatedASpecPoints: number | null;
  compliance: SpecCompliance;
}

export interface SpecCatalogSuggestion {
  catalogCar: CatalogCar;
  kgPerHp: number;
  deltaPct: number;
}

export interface SpecField {
  targetKgPerHp: number;
  bandPct: number;
  garage: SpecGarageEntry[];
  catalogSuggestions: SpecCatalogSuggestion[];
}

export function buildSpecField(params: {
  garage: GarageCar[];
  catalog: CatalogCar[];
  targetKgPerHp: number;
  requiredTire: TireCompound;
  event?: GameEvent | null;
  locale?: Locale;
  catalogLimit?: number;
}): SpecField {
  const { garage, catalog, targetKgPerHp, requiredTire, event } = params;
  const byId = new Map(catalog.map((c) => [c.id, c]));

  const entries: SpecGarageEntry[] = [];
  for (const garageCar of garage) {
    const catalogCar = byId.get(garageCar.catalogCarId);
    if (!catalogCar) continue;
    const specs = computeEffectiveSpecs(garageCar, catalogCar);
    const kgPerHp = specs.kgPerHp;
    const deltaPct =
      kgPerHp !== null && targetKgPerHp > 0
        ? Number((((kgPerHp - targetKgPerHp) / targetKgPerHp) * 100).toFixed(1))
        : null;

    let estimatedASpecPoints: number | null = null;
    if (event) {
      estimatedASpecPoints = analyzeCarForEvent({
        garageCar,
        catalogCar,
        event,
        locale: params.locale ?? 'en',
      }).estimatedASpecPoints;
    } else if (specs.effectiveHp && specs.effectiveWeightKg) {
      // Free target: score against a synthetic opponent exactly on target.
      const oppHp = 250;
      estimatedASpecPoints = estimateASpecScore({
        playerHp: specs.effectiveHp,
        playerWeightKg: specs.effectiveWeightKg,
        playerFrontTire: requiredTire,
        playerDownforce: 0,
        opponentHp: oppHp,
        opponentWeightKg: Math.round(oppHp * targetKgPerHp),
        opponentTire: requiredTire,
      });
    }

    entries.push({
      garageCar,
      catalogCar,
      kgPerHp,
      deltaPct,
      inBand: deltaPct !== null && Math.abs(deltaPct) <= SPEC_BAND * 100,
      estimatedASpecPoints,
      compliance: evaluateSpecCompliance(garageCar, requiredTire),
    });
  }
  entries.sort((a, b) => {
    const da = a.deltaPct === null ? Infinity : Math.abs(a.deltaPct);
    const db = b.deltaPct === null ? Infinity : Math.abs(b.deltaPct);
    return da - db;
  });

  const ownedIds = new Set(garage.map((c) => c.catalogCarId));
  const suggestions: SpecCatalogSuggestion[] = [];
  for (const catalogCar of catalog) {
    if (ownedIds.has(catalogCar.id)) continue;
    if (!catalogCar.baseHp || !catalogCar.baseWeightKg) continue;
    const kgPerHp = catalogCar.baseWeightKg / catalogCar.baseHp;
    const deltaPct = ((kgPerHp - targetKgPerHp) / targetKgPerHp) * 100;
    if (Math.abs(deltaPct) <= SPEC_BAND * 100) {
      suggestions.push({
        catalogCar,
        kgPerHp: Number(kgPerHp.toFixed(2)),
        deltaPct: Number(deltaPct.toFixed(1)),
      });
    }
  }
  suggestions.sort((a, b) => Math.abs(a.deltaPct) - Math.abs(b.deltaPct));

  return {
    targetKgPerHp,
    bandPct: SPEC_BAND * 100,
    garage: entries,
    catalogSuggestions: suggestions.slice(0, params.catalogLimit ?? 12),
  };
}

/**
 * Record a Spec Race. Deliberately separate from the Nuzlocke run:
 * it never eliminates a car and never touches event progress.
 */
export function createSpecRaceLog(params: {
  event?: GameEvent | null;
  freeTargetLabel: string;
  garageCar: GarageCar;
  carLabel: string;
  position?: number;
  targetKgPerHp: number;
  requiredTire: TireCompound;
  compliant: boolean;
  now?: Date;
}): SpecRaceLogEntry {
  return {
    id: `spec-${(params.now ?? new Date()).getTime()}-${params.garageCar.id}`,
    timestamp: (params.now ?? new Date()).toISOString(),
    eventId: params.event?.id,
    eventName: params.event?.name ?? params.freeTargetLabel,
    garageCarId: params.garageCar.id,
    carLabel: params.carLabel,
    position: params.position,
    targetKgPerHp: params.targetKgPerHp,
    requiredTire: params.requiredTire,
    compliant: params.compliant,
  };
}
