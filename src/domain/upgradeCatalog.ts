import type { CatalogCar, GarageCar } from './types';
import { computeEffectiveSpecs } from './parts';

/**
 * GT4 tune-shop structure (Spec II US): categories and stages as in game.
 * Sources: GTPlanet "GT4: Tuning Information" and community tuning guides
 * (cited in CREDITS.md). Eligibility is rule-based and transparent:
 * race cars ship with racing hardware, forced-induction rules follow the
 * stock aspiration, and anything model-specific is 'verify' (check in the
 * in-game tune shop) rather than a invented certainty.
 */

export type PartStatus = 'available' | 'unavailable' | 'factory' | 'verify';

export interface PartDefinition {
  id: string;
  /** i18n key suffix under parts.* */
  labelKey: string;
  kind: 'stage' | 'level' | 'toggle';
  /** Option values for stage/level (0 = stock). */
  options?: string[];
  get: (car: GarageCar) => string;
  set: (car: GarageCar, value: string) => GarageCar;
  status: (catalog: CatalogCar, car: GarageCar) => PartStatus;
  /** Estimated HP multiplier range for the top/next step (advisor). */
  hpRange?: [number, number];
  weightRange?: [number, number];
}

const race = (c: CatalogCar) => c.carClass === 'Race';
const electric = (c: CatalogCar) => c.aspiration === 'Electric';
const forced = (c: CatalogCar) => c.aspiration === 'Turbo' || c.aspiration === 'Supercharged';

function up(car: GarageCar, patch: Partial<GarageCar['upgrades']>): GarageCar {
  return { ...car, upgrades: { ...car.upgrades, ...patch } };
}
const stageOpts = (n: number) => Array.from({ length: n + 1 }, (_, i) => String(i));

export const PART_CATALOG: PartDefinition[] = [
  { id: 'weight', labelKey: 'weightReduction', kind: 'stage', options: stageOpts(3),
    get: (c) => String(c.upgrades.weightReductionStage),
    set: (c, v) => up(c, { weightReductionStage: Number(v) as 0|1|2|3 }),
    status: (cat) => (race(cat) ? 'verify' : 'available'), weightRange: [0.93, 0.95] },
  { id: 'engine', labelKey: 'engineStage', kind: 'stage', options: stageOpts(3),
    get: (c) => String(c.upgrades.engineStage),
    set: (c, v) => up(c, { engineStage: Number(v) as 0|1|2|3 }),
    status: (cat) => (electric(cat) || forced(cat) ? 'unavailable' : race(cat) ? 'verify' : 'available'),
    hpRange: [1.12, 1.2] },
  { id: 'turbo', labelKey: 'turboStage', kind: 'stage', options: stageOpts(5),
    get: (c) => String(c.upgrades.turboStage ?? (c.upgrades.turboOrSupercharger ? 2 : 0)),
    set: (c, v) => up(c, { turboStage: Number(v) as 0|1|2|3|4|5, turboOrSupercharger: Number(v) > 0, supercharger: Number(v) > 0 ? false : c.upgrades.supercharger }),
    status: (cat) => electric(cat) || cat.aspiration === 'Supercharged' ? 'unavailable'
      : cat.aspiration === 'Turbo' ? 'available' : 'verify',
    hpRange: [1.28, 1.42] },
  { id: 'supercharger', labelKey: 'supercharger', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.supercharger)),
    set: (c, v) => up(c, { supercharger: v === 'true', turboStage: v === 'true' ? 0 : c.upgrades.turboStage, turboOrSupercharger: v === 'true' }),
    status: (cat) => electric(cat) || cat.aspiration === 'Turbo' ? 'unavailable'
      : cat.aspiration === 'Supercharged' ? 'factory' : 'verify',
    hpRange: [1.2, 1.35] },
  { id: 'ecu', labelKey: 'ecu', kind: 'toggle',
    get: (c) => String(c.upgrades.ecuChip), set: (c, v) => up(c, { ecuChip: v === 'true' }),
    status: (cat) => (electric(cat) ? 'unavailable' : race(cat) ? 'verify' : 'available'), hpRange: [1.03, 1.05] },
  { id: 'intake', labelKey: 'intake', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.intake)), set: (c, v) => up(c, { intake: v === 'true' }),
    status: (cat) => (electric(cat) ? 'unavailable' : race(cat) ? 'factory' : 'available'), hpRange: [1.02, 1.04] },
  { id: 'exhaust', labelKey: 'exhaust', kind: 'level', options: ['stock', 'sports', 'semi', 'racing'],
    get: (c) => c.upgrades.exhaust, set: (c, v) => up(c, { exhaust: v as GarageCar['upgrades']['exhaust'] }),
    status: (cat) => (electric(cat) ? 'unavailable' : race(cat) ? 'factory' : 'available'), hpRange: [1.04, 1.07] },
  { id: 'intercooler', labelKey: 'intercooler', kind: 'level', options: ['stock', 'sports', 'racing'],
    get: (c) => c.upgrades.intercooler ?? 'stock',
    set: (c, v) => up(c, { intercooler: v as 'stock'|'sports'|'racing' }),
    status: (cat, car) => electric(cat) ? 'unavailable'
      : cat.aspiration === 'Turbo' || (car.upgrades.turboStage ?? 0) > 0 ? 'available' : 'unavailable',
    hpRange: [1.03, 1.05] },
  { id: 'portPolish', labelKey: 'portPolish', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.portPolish)), set: (c, v) => up(c, { portPolish: v === 'true' }),
    status: (cat) => (electric(cat) ? 'unavailable' : race(cat) ? 'verify' : 'available'), hpRange: [1.01, 1.03] },
  { id: 'engineBalancing', labelKey: 'engineBalancing', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.engineBalancing)), set: (c, v) => up(c, { engineBalancing: v === 'true' }),
    status: (cat) => (electric(cat) ? 'unavailable' : race(cat) ? 'verify' : 'available'), hpRange: [1.01, 1.02] },
  { id: 'displacementUp', labelKey: 'displacementUp', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.displacementUp)), set: (c, v) => up(c, { displacementUp: v === 'true' }),
    status: (cat) => (electric(cat) ? 'unavailable' : 'verify'), hpRange: [1.03, 1.08] },
  { id: 'suspension', labelKey: 'suspension', kind: 'level', options: ['stock', 'sports', 'semi', 'full'],
    get: (c) => c.upgrades.suspensionLevel ?? (c.upgrades.suspension ? 'full' : 'stock'),
    set: (c, v) => up(c, { suspensionLevel: v as 'stock'|'sports'|'semi'|'full', suspension: v !== 'stock' }),
    status: (cat) => (race(cat) ? 'factory' : 'available') },
  { id: 'brakes', labelKey: 'brakes', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.brakes)), set: (c, v) => up(c, { brakes: v === 'true' }),
    status: (cat) => (race(cat) ? 'factory' : 'available') },
  { id: 'brakeController', labelKey: 'brakeController', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.brakeController)), set: (c, v) => up(c, { brakeController: v === 'true' }),
    status: (cat) => (race(cat) ? 'verify' : 'available') },
  { id: 'transmission', labelKey: 'transmission', kind: 'level', options: ['stock', 'close', 'superClose', 'full'],
    get: (c) => c.upgrades.transmissionLevel ?? (c.upgrades.customTransmission ? 'full' : 'stock'),
    set: (c, v) => up(c, { transmissionLevel: v as 'stock'|'close'|'superClose'|'full', customTransmission: v === 'full' }),
    status: (cat) => (race(cat) ? 'factory' : 'available') },
  { id: 'lsd', labelKey: 'lsd', kind: 'level', options: ['stock', '1way', '1.5way', '2way', 'full'],
    get: (c) => c.upgrades.lsd ?? 'stock',
    set: (c, v) => up(c, { lsd: v as NonNullable<GarageCar['upgrades']['lsd']> }),
    status: (cat) => (race(cat) ? 'factory' : 'available') },
  { id: 'clutch', labelKey: 'clutch', kind: 'stage', options: stageOpts(3),
    get: (c) => String(c.upgrades.clutchStage ?? 0),
    set: (c, v) => up(c, { clutchStage: Number(v) as 0|1|2|3 }),
    status: (cat) => (race(cat) ? 'verify' : 'available') },
  { id: 'flywheel', labelKey: 'flywheel', kind: 'stage', options: stageOpts(3),
    get: (c) => String(c.upgrades.flywheelStage ?? 0),
    set: (c, v) => up(c, { flywheelStage: Number(v) as 0|1|2|3 }),
    status: (cat) => (race(cat) ? 'verify' : 'available') },
  { id: 'carbonDriveshaft', labelKey: 'carbonDriveshaft', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.carbonDriveshaft)), set: (c, v) => up(c, { carbonDriveshaft: v === 'true' }),
    status: (cat) => (cat.drivetrain === 'FR' || cat.drivetrain === '4WD' ? 'available' : 'verify') },
  { id: 'vcd', labelKey: 'vcd', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.vcdController)), set: (c, v) => up(c, { vcdController: v === 'true' }),
    status: (cat, car) => (cat.drivetrain === '4WD' || car.upgrades.awdSwapSpecII ? 'available' : 'unavailable') },
  { id: 'wing', labelKey: 'wing', kind: 'toggle',
    get: (c) => String(c.upgrades.wingDownforce), set: (c, v) => up(c, { wingDownforce: v === 'true' }),
    status: (cat) => (race(cat) ? 'factory' : 'available') },
  { id: 'rollCage', labelKey: 'rollCage', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.rollCage)), set: (c, v) => up(c, { rollCage: v === 'true' }),
    status: (cat) => (race(cat) ? 'factory' : 'verify') },
  { id: 'rigidity', labelKey: 'rigidity', kind: 'toggle',
    get: (c) => String(Boolean(c.upgrades.rigidity)), set: (c, v) => up(c, { rigidity: v === 'true' }),
    status: () => 'verify' },
  { id: 'nitrous', labelKey: 'nitrous', kind: 'toggle',
    get: (c) => String(c.upgrades.nitrous), set: (c, v) => up(c, { nitrous: v === 'true' }),
    status: (cat) => (electric(cat) ? 'unavailable' : 'available') },
  { id: 'awdSwap', labelKey: 'awdSwap', kind: 'toggle',
    get: (c) => String(c.upgrades.awdSwapSpecII), set: (c, v) => up(c, { awdSwapSpecII: v === 'true' }),
    status: (cat) => (cat.canAwdSwap ? 'available' : cat.drivetrain === '4WD' ? 'factory' : 'unavailable') },
];

export function partStatus(id: string, catalog: CatalogCar, car: GarageCar): PartStatus {
  return PART_CATALOG.find((p) => p.id === id)?.status(catalog, car) ?? 'verify';
}

export interface RecommendedUpgrade {
  partId: string;
  /** Next option to buy, e.g. stage number or level name. */
  nextValue: string;
  status: PartStatus;
  reasonCode: 'grip' | 'weight' | 'power' | 'handling' | 'drivetrain' | 'braking';
  projectedHp: number | null;
  projectedWeightKg: number | null;
}

/**
 * Prioritised next upgrades for a car, respecting eligibility and what is
 * already installed. Order: tires, weight, cheap power, handling,
 * drivetrain, big power. Factory/unavailable parts never recommended.
 */
export function recommendNextUpgrades(car: GarageCar, catalog: CatalogCar, limit = 6): RecommendedUpgrade[] {
  const specs = computeEffectiveSpecs(car, catalog);
  const order: Array<[string, RecommendedUpgrade['reasonCode']]> = [
    ['weight', 'weight'], ['ecu', 'power'], ['intake', 'power'], ['exhaust', 'power'],
    ['suspension', 'handling'], ['brakes', 'braking'], ['transmission', 'drivetrain'],
    ['lsd', 'drivetrain'], ['engine', 'power'], ['turbo', 'power'], ['intercooler', 'power'],
    ['clutch', 'drivetrain'], ['flywheel', 'drivetrain'], ['portPolish', 'power'],
    ['engineBalancing', 'power'], ['nitrous', 'power'],
  ];
  const out: RecommendedUpgrade[] = [];
  let hp = specs.effectiveHp;
  let kg = specs.effectiveWeightKg;
  for (const [id, reasonCode] of order) {
    if (out.length >= limit) break;
    const def = PART_CATALOG.find((p) => p.id === id);
    if (!def) continue;
    const status = def.status(catalog, car);
    if (status === 'unavailable' || status === 'factory') continue;
    const current = def.get(car);
    let nextValue: string | null = null;
    if (def.kind === 'toggle') nextValue = current === 'true' ? null : 'true';
    else if (def.options) {
      const i = def.options.indexOf(current);
      nextValue = i >= 0 && i < def.options.length - 1 ? def.options[i + 1] : null;
    }
    if (!nextValue) continue;
    if (hp !== null && def.hpRange) hp = Math.round(hp * ((def.hpRange[0] + def.hpRange[1]) / 2));
    if (kg !== null && def.weightRange) kg = Math.round(kg * ((def.weightRange[0] + def.weightRange[1]) / 2));
    out.push({ partId: id, nextValue, status, reasonCode, projectedHp: hp, projectedWeightKg: kg });
  }
  return out;
}
