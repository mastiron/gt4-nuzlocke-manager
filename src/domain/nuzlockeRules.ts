import type {
  CarAcquisitionSource,
  CarUpgrades,
  CatalogCar,
  EventProgress,
  GameEvent,
  GarageCar,
  NuzlockeRules,
  RaceLogEntry,
  RaceOutcome,
  StarterLicenseId,
  StarterLicenseProgress,
} from './types';
import { translate, type Locale } from '../i18n/messages';

export const DEFAULT_NUZLOCKE_RULES: NuzlockeRules = {
  maxAliveCars: 6,
  requireStarterLicenses: ['B', 'A', 'IB', 'IA'],
  eliminateOnLoss: true,
  eliminateOnBelowMinASpec: false,
  minASpecPoints: 100,
  allowFreeDealership: false,
  onePrizePerEvent: true,
};

export const DEFAULT_CAR_UPGRADES: CarUpgrades = {
  engineStage: 0,
  turboOrSupercharger: false,
  ecuChip: false,
  exhaust: 'stock',
  weightReductionStage: 0,
  wingDownforce: false,
  nitrous: false,
  awdSwapSpecII: false,
  customTransmission: false,
  suspension: false,
};

export function createInitialStarterLicenses(): StarterLicenseProgress[] {
  const ids: StarterLicenseId[] = ['B', 'A', 'IB', 'IA'];
  return ids.map((licenseId) => ({
    licenseId,
    medal: 'none',
  }));
}

export function countAliveCars(garage: GarageCar[]): number {
  return garage.filter((c) => c.status === 'alive').length;
}

export function canAddAliveCar(
  garage: GarageCar[],
  rules: NuzlockeRules,
  locale: Locale = 'en',
): { allowed: boolean; reason?: string } {
  const alive = countAliveCars(garage);
  if (alive >= rules.maxAliveCars) {
    return {
      allowed: false,
      reason: translate(locale, 'domain.garageLimit', { max: rules.maxAliveCars }),
    };
  }
  return { allowed: true };
}

export function canAcquireFromSource(
  source: CarAcquisitionSource,
  rules: NuzlockeRules,
  locale: Locale = 'en',
): { allowed: boolean; reason?: string } {
  if ((source === 'dealership' || source === 'used') && !rules.allowFreeDealership) {
    return {
      allowed: false,
      reason: translate(locale, 'domain.dealershipDisabled'),
    };
  }
  return { allowed: true };
}

export function createGarageCarFromCatalog(
  catalogCar: CatalogCar,
  source: CarAcquisitionSource,
  options?: {
    id?: string;
    nickname?: string;
    sourceDetail?: string;
    nowIso?: string;
  },
): GarageCar {
  const now = options?.nowIso ?? new Date().toISOString();
  const id = options?.id ?? `car-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    catalogCarId: catalogCar.id,
    nickname: options?.nickname?.trim() || undefined,
    source,
    sourceDetail: options?.sourceDetail,
    status: 'alive',
    acquiredAt: now,
    currentHp: catalogCar.baseHp,
    currentWeightKg: catalogCar.baseWeightKg,
    frontTire: catalogCar.carClass === 'Race' ? 'R2_RacingHard' : 'N3_Street',
    rearTire: catalogCar.carClass === 'Race' ? 'R2_RacingHard' : 'N3_Street',
    downforceLevel: catalogCar.carClass === 'Race' ? 40 : 0,
    upgrades: { ...DEFAULT_CAR_UPGRADES },
  };
}

export function isStarterSetupComplete(
  starterLicenses: StarterLicenseProgress[],
  rules: NuzlockeRules,
): boolean {
  return rules.requireStarterLicenses.every((reqId) => {
    const entry = starterLicenses.find((l) => l.licenseId === reqId);
    return entry && entry.medal !== 'none';
  });
}

export function canClaimEventPrize(
  eventId: string,
  progressList: EventProgress[],
  rules: NuzlockeRules,
  locale: Locale = 'en',
): { allowed: boolean; reason?: string } {
  if (!rules.onePrizePerEvent) return { allowed: true };
  const progress = progressList.find((p) => p.eventId === eventId);
  if (progress?.prizeClaimedCarId) {
    return {
      allowed: false,
      reason: translate(locale, 'domain.prizeAlreadyClaimed'),
    };
  }
  return { allowed: true };
}

export function evaluateRaceOutcome(params: {
  position?: number;
  aspecPoints?: number;
  dnf?: boolean;
  rules: NuzlockeRules;
  locale?: Locale;
}): { outcome: RaceOutcome; shouldEliminate: boolean; eliminationReason?: string } {
  const { position, aspecPoints, dnf, rules } = params;
  const locale = params.locale ?? 'en';

  if (dnf) {
    return {
      outcome: 'dnf',
      shouldEliminate: rules.eliminateOnLoss,
      eliminationReason: rules.eliminateOnLoss ? translate(locale, 'domain.elimDnf') : undefined,
    };
  }

  if (position !== undefined && position > 1) {
    return {
      outcome: 'loss',
      shouldEliminate: rules.eliminateOnLoss,
      eliminationReason: rules.eliminateOnLoss
        ? translate(locale, 'domain.elimLoss', { position })
        : undefined,
    };
  }

  if (rules.eliminateOnBelowMinASpec && aspecPoints !== undefined && aspecPoints < rules.minASpecPoints) {
    return {
      outcome: 'win',
      shouldEliminate: true,
      eliminationReason: translate(locale, 'domain.elimBelowTarget', {
        points: aspecPoints,
        target: rules.minASpecPoints,
      }),
    };
  }

  return {
    outcome: 'win',
    shouldEliminate: false,
  };
}

export function applyRaceResult(params: {
  garage: GarageCar[];
  eventProgress: EventProgress[];
  raceLogs: RaceLogEntry[];
  event: GameEvent;
  garageCarId: string;
  catalogCarName: string;
  position?: number;
  aspecPoints?: number;
  dnf?: boolean;
  championshipName?: string;
  markEventCompleted?: boolean;
  notes?: string;
  rules: NuzlockeRules;
  nowIso?: string;
  locale?: Locale;
}): {
  garage: GarageCar[];
  eventProgress: EventProgress[];
  raceLogs: RaceLogEntry[];
  logEntry: RaceLogEntry;
  eliminatedCar: boolean;
} {
  const now = params.nowIso ?? new Date().toISOString();
  const locale = params.locale ?? 'en';
  const targetCar = params.garage.find((c) => c.id === params.garageCarId);
  if (!targetCar) {
    throw new Error(translate(locale, 'domain.carNotFoundGarage'));
  }
  if (targetCar.status !== 'alive') {
    throw new Error(translate(locale, 'domain.carNotAliveRecord'));
  }

  const evaluation = evaluateRaceOutcome({
    position: params.position,
    aspecPoints: params.aspecPoints,
    dnf: params.dnf,
    rules: params.rules,
    locale,
  });

  const nextGarage = params.garage.map((car) => {
    if (car.id !== params.garageCarId) return car;
    if (!evaluation.shouldEliminate) return car;
    return {
      ...car,
      status: 'dead' as const,
      eliminatedAt: now,
            eliminationReason: `${params.event.name}: ${evaluation.eliminationReason ?? translate(locale, 'domain.eliminatedFallback')}`,
    };
  });

  const existingProgress = params.eventProgress.find((p) => p.eventId === params.event.id);
  const won = evaluation.outcome === 'win';
  const shouldMarkComplete = params.markEventCompleted ?? won;

  const updatedProgress: EventProgress = {
    eventId: params.event.id,
    completed: existingProgress?.completed || shouldMarkComplete,
    bestPosition:
      params.position === undefined
        ? existingProgress?.bestPosition
        : existingProgress?.bestPosition !== undefined
          ? Math.min(existingProgress.bestPosition, params.position)
          : params.position,
    bestASpecPoints:
      params.aspecPoints === undefined
        ? existingProgress?.bestASpecPoints
        : existingProgress?.bestASpecPoints !== undefined
          ? Math.max(existingProgress.bestASpecPoints, params.aspecPoints)
          : params.aspecPoints,
    attempts: (existingProgress?.attempts ?? 0) + 1,
    prizeClaimedCarId: existingProgress?.prizeClaimedCarId,
    completedAt:
      existingProgress?.completedAt ?? (shouldMarkComplete ? now : undefined),
    manualCompleted: existingProgress?.manualCompleted,
    completedWithCarId: shouldMarkComplete
      ? params.garageCarId
      : existingProgress?.completedWithCarId,
  };

  const nextEventProgress = existingProgress
    ? params.eventProgress.map((p) => (p.eventId === params.event.id ? updatedProgress : p))
    : [...params.eventProgress, updatedProgress];

  const logEntry: RaceLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: now,
    eventId: params.event.id,
    eventName: params.event.name,
    championshipName: params.championshipName || (params.event.isChampionship ? params.event.name : undefined),
    garageCarId: params.garageCarId,
    carLabel: targetCar.nickname ? `${targetCar.nickname} (${params.catalogCarName})` : params.catalogCarName,
    position: params.position,
    aspecPoints: params.aspecPoints,
    isChampionship: params.event.isChampionship,
    outcome: evaluation.outcome,
    causedElimination: evaluation.shouldEliminate,
    notes: params.notes,
  };

  return {
    garage: nextGarage,
    eventProgress: nextEventProgress,
    raceLogs: [logEntry, ...params.raceLogs],
    logEntry,
    eliminatedCar: evaluation.shouldEliminate,
  };
}

/** Recompute one event's progress from its race logs + manual toggle. */
export function recomputeEventProgress(
  eventId: string,
  raceLogs: RaceLogEntry[],
  existing?: EventProgress,
): EventProgress {
  const logs = raceLogs.filter((l) => l.eventId === eventId);
  const positions = logs.map((l) => l.position).filter((v): v is number => v !== undefined);
  const points = logs.map((l) => l.aspecPoints).filter((v): v is number => v !== undefined);
  const winLog = logs.find((l) => l.outcome === 'win');
  const completed = Boolean(existing?.manualCompleted || winLog);
  return {
    eventId,
    completed,
    bestPosition: positions.length ? Math.min(...positions) : undefined,
    bestASpecPoints: points.length ? Math.max(...points) : undefined,
    attempts: logs.length,
    prizeClaimedCarId: existing?.prizeClaimedCarId,
    completedAt: completed ? (existing?.completedAt ?? winLog?.timestamp) : undefined,
    manualCompleted: existing?.manualCompleted,
    completedWithCarId: winLog?.garageCarId ?? (existing?.manualCompleted ? existing.completedWithCarId : undefined),
  };
}

/** Undo a race registration: removes the log, recomputes event progress,
 *  and revives the car if this entry had eliminated it. */
export function deleteRaceLog(params: {
  garage: GarageCar[];
  eventProgress: EventProgress[];
  raceLogs: RaceLogEntry[];
  logId: string;
}): { garage: GarageCar[]; eventProgress: EventProgress[]; raceLogs: RaceLogEntry[]; removed?: RaceLogEntry } {
  const removed = params.raceLogs.find((l) => l.id === params.logId);
  if (!removed) return { ...params, removed: undefined };
  const raceLogs = params.raceLogs.filter((l) => l.id !== params.logId);
  const existing = params.eventProgress.find((p) => p.eventId === removed.eventId);
  const recomputed = recomputeEventProgress(removed.eventId, raceLogs, existing);
  const eventProgress = existing
    ? params.eventProgress.map((p) => (p.eventId === removed.eventId ? recomputed : p))
    : [...params.eventProgress, recomputed];
  const garage = removed.causedElimination
    ? params.garage.map((c) =>
        c.id === removed.garageCarId && c.status === 'dead'
          ? { ...c, status: 'alive' as const, eliminatedAt: undefined, eliminationReason: undefined }
          : c,
      )
    : params.garage;
  return { garage, eventProgress, raceLogs, removed };
}

/** Correct position / A-Spec points of an existing registration. */
export function updateRaceLog(params: {
  eventProgress: EventProgress[];
  raceLogs: RaceLogEntry[];
  logId: string;
  position?: number;
  aspecPoints?: number;
  rules: NuzlockeRules;
  locale?: Locale;
}): { eventProgress: EventProgress[]; raceLogs: RaceLogEntry[] } {
  const raceLogs = params.raceLogs.map((l) => {
    if (l.id !== params.logId) return l;
    const position = params.position;
    const outcome: RaceOutcome =
      l.outcome === 'dnf' ? 'dnf' : position === undefined || position === 1 ? 'win' : 'loss';
    return { ...l, position, aspecPoints: params.aspecPoints, outcome };
  });
  const target = raceLogs.find((l) => l.id === params.logId);
  if (!target) return { eventProgress: params.eventProgress, raceLogs };
  const existing = params.eventProgress.find((p) => p.eventId === target.eventId);
  const recomputed = recomputeEventProgress(target.eventId, raceLogs, existing);
  const eventProgress = existing
    ? params.eventProgress.map((p) => (p.eventId === target.eventId ? recomputed : p))
    : [...params.eventProgress, recomputed];
  return { eventProgress, raceLogs };
}
