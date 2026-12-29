import { DATASET_META } from '../data/meta';
import type {
  BackupPayload,
  CatalogCar,
  EventProgress,
  GarageCar,
  NuzlockeRules,
  RaceLogEntry,
  SpecRaceLogEntry,
  StarterLicenseProgress,
} from '../domain/types';
import { translate, type Locale } from '../i18n/messages';

/**
 * Versione di schema backup più recente che questa build sa importare.
 * Un backup con schemaVersion superiore arriva da una versione più nuova
 * dell'app: va rifiutato, non importato "a fiducia".
 */
export const SUPPORTED_BACKUP_SCHEMA_VERSION = DATASET_META.schemaVersion;

/** Limite di sanità per sezione: oltre, il file non è un backup plausibile. */
const MAX_RECORDS_PER_SECTION = 50_000;

export function buildBackupPayload(state: {
  rules: NuzlockeRules;
  garageCars: GarageCar[];
  customCatalogCars?: CatalogCar[];
  starterLicenses: StarterLicenseProgress[];
  eventProgress: EventProgress[];
  raceLogs: RaceLogEntry[];
  specRaceLogs?: SpecRaceLogEntry[];
}): BackupPayload {
  return {
    schemaVersion: DATASET_META.schemaVersion,
    datasetVersion: DATASET_META.datasetVersion,
    exportedAt: new Date().toISOString(),
    rules: state.rules,
    garageCars: state.garageCars,
    customCatalogCars: state.customCatalogCars ?? [],
    starterLicenses: state.starterLicenses,
    eventProgress: state.eventProgress,
    raceLogs: state.raceLogs,
    specRaceLogs: state.specRaceLogs ?? [],
  };
}

export function serializeBackup(payload: BackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

export interface BackupSummary {
  schemaVersion: number;
  datasetVersion: string;
  exportedAt: string;
  counts: {
    garageCars: number;
    customCatalogCars: number;
    starterLicenses: number;
    eventProgress: number;
    raceLogs: number;
    specRaceLogs: number;
  };
}

/** Riepilogo da mostrare nella conferma di import, prima di sovrascrivere. */
export function summarizeBackup(payload: BackupPayload): BackupSummary {
  return {
    schemaVersion: payload.schemaVersion,
    datasetVersion: payload.datasetVersion,
    exportedAt: payload.exportedAt,
    counts: {
      garageCars: payload.garageCars.length,
      customCatalogCars: payload.customCatalogCars?.length ?? 0,
      starterLicenses: payload.starterLicenses.length,
      eventProgress: payload.eventProgress.length,
      raceLogs: payload.raceLogs.length,
      specRaceLogs: payload.specRaceLogs?.length ?? 0,
    },
  };
}

// ---------------------------------------------------------------------------
// Validazione per-record
//
// L'import sostituisce TUTTI i dati locali: ogni record va verificato campo
// per campo prima di toccare il database. Gli errori indicano sezione, indice
// e campo, così l'utente capisce cosa non va nel file.
// ---------------------------------------------------------------------------

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNullablePositiveNumber(value: unknown): boolean {
  return value === null || (isFiniteNumber(value) && value > 0);
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

const VERIFICATION_STATUSES = ['verified', 'partial', 'unverified'] as const;
const REGIONS = ['JP', 'EU', 'US', 'KR', 'AU', 'OTHER'] as const;
const DRIVETRAINS = ['FF', 'FR', 'MR', 'RR', '4WD', 'Unknown'] as const;
const ASPIRATIONS = ['NA', 'Turbo', 'Supercharged', 'Electric', 'Hybrid', 'Unknown'] as const;
const CAR_CLASSES = ['Normal', 'Tuner', 'Race', 'Concept', 'Classic'] as const;
const TIRE_COMPOUNDS = [
  'N1_Economy',
  'N2_Comfort',
  'N3_Street',
  'S1_SportsHard',
  'S2_SportsMedium',
  'S3_SportsSoft',
  'R1_RacingSuperHard',
  'R2_RacingHard',
  'R3_RacingMedium',
  'R4_RacingSoft',
  'R5_Qualifying',
  'Dirt',
  'Snow',
] as const;
const GARAGE_STATUSES = ['alive', 'dead', 'retired'] as const;
const ACQUISITION_SOURCES = [
  'starter_B',
  'starter_A',
  'starter_IB',
  'starter_IA',
  'event_prize',
  'dealership',
  'used',
  'other',
] as const;
const STARTER_LICENSE_IDS = ['B', 'A', 'IB', 'IA'] as const;
const MEDAL_TIERS = ['none', 'bronze', 'silver', 'gold'] as const;
const RACE_OUTCOMES = ['win', 'loss', 'dnf'] as const;
const EXHAUST_TYPES = ['stock', 'sports', 'semi', 'racing'] as const;

function validateRules(value: unknown, locale: Locale): string | null {
  if (!isRecord(value)) return translate(locale, 'backup.rulesInvalid');
  if (!isIntInRange(value.maxAliveCars, 1, 20)) {
    return translate(locale, 'backup.rulesMaxAlive');
  }
  if (!isIntInRange(value.minASpecPoints, 1, 200)) {
    return translate(locale, 'backup.rulesMinASpec');
  }
  if (
    !Array.isArray(value.requireStarterLicenses) ||
    !value.requireStarterLicenses.every((id) => isOneOf(id, STARTER_LICENSE_IDS)) ||
    new Set(value.requireStarterLicenses).size !== value.requireStarterLicenses.length
  ) {
    return translate(locale, 'backup.rulesLicenses');
  }
  for (const field of [
    'eliminateOnLoss',
    'eliminateOnBelowMinASpec',
    'allowFreeDealership',
    'onePrizePerEvent',
  ] as const) {
    if (typeof value[field] !== 'boolean') return translate(locale, 'backup.fieldMustBeBoolean', { where: `rules.${field}` });
  }
  return null;
}

function validateUpgrades(value: unknown, where: string, locale: Locale): string | null {
  if (!isRecord(value)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.upgrades` });
  if (!isIntInRange(value.engineStage, 0, 3)) return translate(locale, 'backup.rangeInvalid', { where: `${where}.upgrades.engineStage`, min: 0, max: 3 });
  if (!isIntInRange(value.weightReductionStage, 0, 3)) {
    return translate(locale, 'backup.rangeInvalid', {
      where: `${where}.upgrades.weightReductionStage`,
      min: 0,
      max: 3,
    });
  }
  if (!isOneOf(value.exhaust, EXHAUST_TYPES)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.upgrades.exhaust` });
  for (const field of [
    'turboOrSupercharger',
    'ecuChip',
    'wingDownforce',
    'nitrous',
    'awdSwapSpecII',
    'customTransmission',
    'suspension',
  ] as const) {
    if (typeof value[field] !== 'boolean') return translate(locale, 'backup.fieldMustBeBoolean', { where: `${where}.upgrades.${field}` });
  }
  // Optional installed-parts fields (absent in older backups).
  for (const field of ['intake', 'supercharger', 'brakes', 'brakeController', 'carbonDriveshaft', 'portPolish', 'engineBalancing', 'displacementUp', 'rollCage', 'rigidity', 'vcdController'] as const) {
    if (value[field] !== undefined && typeof value[field] !== 'boolean') {
      return translate(locale, 'backup.fieldMustBeBoolean', { where: `${where}.upgrades.${field}` });
    }
  }
  if (value.turboStage !== undefined && !isIntInRange(value.turboStage, 0, 5)) {
    return translate(locale, 'backup.rangeInvalid', { where: `${where}.upgrades.turboStage`, min: 0, max: 5 });
  }
  for (const field of ['clutchStage', 'flywheelStage'] as const) {
    if (value[field] !== undefined && !isIntInRange(value[field], 0, 3)) {
      return translate(locale, 'backup.rangeInvalid', { where: `${where}.upgrades.${field}`, min: 0, max: 3 });
    }
  }
  if (value.intercooler !== undefined && !isOneOf(value.intercooler, ['stock', 'sports', 'racing'] as const)) {
    return translate(locale, 'backup.fieldInvalid', { where: `${where}.upgrades.intercooler` });
  }
  if (value.suspensionLevel !== undefined && !isOneOf(value.suspensionLevel, ['stock', 'sports', 'semi', 'full'] as const)) {
    return translate(locale, 'backup.fieldInvalid', { where: `${where}.upgrades.suspensionLevel` });
  }
  if (value.transmissionLevel !== undefined && !isOneOf(value.transmissionLevel, ['stock', 'close', 'superClose', 'full'] as const)) {
    return translate(locale, 'backup.fieldInvalid', { where: `${where}.upgrades.transmissionLevel` });
  }
  if (value.lsd !== undefined && !isOneOf(value.lsd, ['stock', '1way', '1.5way', '2way', 'full'] as const)) {
    return translate(locale, 'backup.fieldInvalid', { where: `${where}.upgrades.lsd` });
  }
  return null;
}

function validateGarageCar(value: unknown, index: number, locale: Locale): string | null {
  const where = `garageCars[${index}]`;
  if (!isRecord(value)) return translate(locale, 'backup.recordInvalid', { where });
  if (!isNonEmptyString(value.id)) return translate(locale, 'backup.fieldMissing', { where: `${where}.id` });
  if (!isNonEmptyString(value.catalogCarId)) return translate(locale, 'backup.fieldMissing', { where: `${where}.catalogCarId` });
  if (!isOneOf(value.source, ACQUISITION_SOURCES)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.source` });
  if (!isOneOf(value.status, GARAGE_STATUSES)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.status` });
  if (!isDateString(value.acquiredAt)) return translate(locale, 'backup.fieldMustBeDate', { where: `${where}.acquiredAt` });
  if (value.eliminatedAt !== undefined && !isDateString(value.eliminatedAt)) {
    return translate(locale, 'backup.fieldMustBeDate', { where: `${where}.eliminatedAt` });
  }
  if (!isNullablePositiveNumber(value.currentHp)) return translate(locale, 'backup.fieldPositiveOrNull', { where: `${where}.currentHp` });
  if (!isNullablePositiveNumber(value.currentWeightKg)) {
    return translate(locale, 'backup.fieldPositiveOrNull', { where: `${where}.currentWeightKg` });
  }
  if (value.currentTorqueNm !== undefined && !isNullablePositiveNumber(value.currentTorqueNm)) {
    return translate(locale, 'backup.fieldPositiveOrNull', { where: `${where}.currentTorqueNm` });
  }
  if (value.specsManualOverride !== undefined && typeof value.specsManualOverride !== 'boolean') {
    return translate(locale, 'backup.fieldMustBeBoolean', { where: `${where}.specsManualOverride` });
  }
  if (!isOneOf(value.frontTire, TIRE_COMPOUNDS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.frontTire` });
  if (!isOneOf(value.rearTire, TIRE_COMPOUNDS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.rearTire` });
  if (!isFiniteNumber(value.downforceLevel) || value.downforceLevel < 0 || value.downforceLevel > 100) {
    return translate(locale, 'backup.rangeInvalid', { where: `${where}.downforceLevel`, min: 0, max: 100 });
  }
  for (const field of ['nickname', 'sourceDetail', 'eliminationReason', 'notes'] as const) {
    if (!isOptionalString(value[field])) return translate(locale, 'backup.fieldMustBeString', { where: `${where}.${field}` });
  }
  return validateUpgrades(value.upgrades, where, locale);
}

function validateCatalogCar(value: unknown, index: number, locale: Locale): string | null {
  const where = `customCatalogCars[${index}]`;
  if (!isRecord(value)) return translate(locale, 'backup.recordInvalid', { where });
  if (!isNonEmptyString(value.id)) return translate(locale, 'backup.fieldMissing', { where: `${where}.id` });
  if (!isNonEmptyString(value.name)) return translate(locale, 'backup.fieldMissing', { where: `${where}.name` });
  if (!isNonEmptyString(value.manufacturer)) return translate(locale, 'backup.fieldMissing', { where: `${where}.manufacturer` });
  if (!isIntInRange(value.year, 1900, 2100)) return translate(locale, 'backup.yearInvalid', { where });
  if (!isOneOf(value.region, REGIONS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.region` });
  if (!isOneOf(value.drivetrain, DRIVETRAINS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.drivetrain` });
  if (!isOneOf(value.aspiration, ASPIRATIONS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.aspiration` });
  if (!isOneOf(value.carClass, CAR_CLASSES)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.carClass` });
  if (!isNullablePositiveNumber(value.baseHp)) return translate(locale, 'backup.fieldPositiveOrNull', { where: `${where}.baseHp` });
  if (!isNullablePositiveNumber(value.baseWeightKg)) {
    return translate(locale, 'backup.fieldPositiveOrNull', { where: `${where}.baseWeightKg` });
  }
  if (!isOneOf(value.verificationStatus, VERIFICATION_STATUSES)) {
    return translate(locale, 'backup.fieldInvalid', { where: `${where}.verificationStatus` });
  }
  if (typeof value.sourceNote !== 'string') return translate(locale, 'backup.fieldMustBeString', { where: `${where}.sourceNote` });
  return null;
}

function validateStarterLicense(value: unknown, index: number, locale: Locale): string | null {
  const where = `starterLicenses[${index}]`;
  if (!isRecord(value)) return translate(locale, 'backup.recordInvalid', { where });
  if (!isOneOf(value.licenseId, STARTER_LICENSE_IDS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.licenseId` });
  if (!isOneOf(value.medal, MEDAL_TIERS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.medal` });
  if (!isOptionalString(value.assignedGarageCarId)) return translate(locale, 'backup.fieldMustBeString', { where: `${where}.assignedGarageCarId` });
  if (value.completedAt !== undefined && !isDateString(value.completedAt)) {
    return translate(locale, 'backup.fieldMustBeDate', { where: `${where}.completedAt` });
  }
  return null;
}

function validateEventProgress(value: unknown, index: number, locale: Locale): string | null {
  const where = `eventProgress[${index}]`;
  if (!isRecord(value)) return translate(locale, 'backup.recordInvalid', { where });
  if (!isNonEmptyString(value.eventId)) return translate(locale, 'backup.fieldMissing', { where: `${where}.eventId` });
  if (typeof value.completed !== 'boolean') return translate(locale, 'backup.fieldMustBeBoolean', { where: `${where}.completed` });
  if (!isIntInRange(value.attempts, 0, 100_000)) return translate(locale, 'backup.attemptsInvalid', { where });
  if (value.bestPosition !== undefined && !isIntInRange(value.bestPosition, 1, 100)) {
    return translate(locale, 'backup.bestPositionInvalid', { where });
  }
  if (
    value.bestASpecPoints !== undefined &&
    (!isFiniteNumber(value.bestASpecPoints) || value.bestASpecPoints < 0)
  ) {
    return translate(locale, 'backup.fieldNonNegative', { where: `${where}.bestASpecPoints` });
  }
  if (!isOptionalString(value.prizeClaimedCarId)) return translate(locale, 'backup.fieldMustBeString', { where: `${where}.prizeClaimedCarId` });
  if (!isOptionalString(value.completedWithCarId)) return translate(locale, 'backup.fieldMustBeString', { where: `${where}.completedWithCarId` });
  if (value.manualCompleted !== undefined && typeof value.manualCompleted !== 'boolean') {
    return translate(locale, 'backup.fieldMustBeBoolean', { where: `${where}.manualCompleted` });
  }
  if (value.completedAt !== undefined && !isDateString(value.completedAt)) {
    return translate(locale, 'backup.fieldMustBeDate', { where: `${where}.completedAt` });
  }
  return null;
}

function validateRaceLog(value: unknown, index: number, locale: Locale): string | null {
  const where = `raceLogs[${index}]`;
  if (!isRecord(value)) return translate(locale, 'backup.recordInvalid', { where });
  if (!isNonEmptyString(value.id)) return translate(locale, 'backup.fieldMissing', { where: `${where}.id` });
  if (!isDateString(value.timestamp)) return translate(locale, 'backup.fieldMustBeDate', { where: `${where}.timestamp` });
  if (!isNonEmptyString(value.eventId)) return translate(locale, 'backup.fieldMissing', { where: `${where}.eventId` });
  if (!isNonEmptyString(value.eventName)) return translate(locale, 'backup.fieldMissing', { where: `${where}.eventName` });
  if (!isNonEmptyString(value.garageCarId)) return translate(locale, 'backup.fieldMissing', { where: `${where}.garageCarId` });
  if (!isNonEmptyString(value.carLabel)) return translate(locale, 'backup.fieldMissing', { where: `${where}.carLabel` });
  if (value.position !== undefined && !isIntInRange(value.position, 1, 100)) return translate(locale, 'backup.positionInvalid', { where });
  if (value.aspecPoints !== undefined && (!isFiniteNumber(value.aspecPoints) || value.aspecPoints < 0)) {
    return translate(locale, 'backup.fieldNonNegative', { where: `${where}.aspecPoints` });
  }
  if (typeof value.isChampionship !== 'boolean') return translate(locale, 'backup.fieldMustBeBoolean', { where: `${where}.isChampionship` });
  if (!isOneOf(value.outcome, RACE_OUTCOMES)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.outcome` });
  if (typeof value.causedElimination !== 'boolean') {
    return translate(locale, 'backup.fieldMustBeBoolean', { where: `${where}.causedElimination` });
  }
  for (const field of ['championshipName', 'notes'] as const) {
    if (!isOptionalString(value[field])) return translate(locale, 'backup.fieldMustBeString', { where: `${where}.${field}` });
  }
  return null;
}

function validateSpecRaceLog(value: unknown, index: number, locale: Locale): string | null {
  const where = `specRaceLogs[${index}]`;
  if (!isRecord(value)) return translate(locale, 'backup.recordInvalid', { where });
  if (!isNonEmptyString(value.id)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.id` });
  if (!isDateString(value.timestamp)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.timestamp` });
  if (!isOptionalString(value.eventId)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.eventId` });
  if (!isNonEmptyString(value.eventName)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.eventName` });
  if (!isNonEmptyString(value.garageCarId)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.garageCarId` });
  if (!isNonEmptyString(value.carLabel)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.carLabel` });
  if (value.position !== undefined && !isIntInRange(value.position, 1, 99)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.position` });
  if (!isFiniteNumber(value.targetKgPerHp) || value.targetKgPerHp <= 0) return translate(locale, 'backup.fieldInvalid', { where: `${where}.targetKgPerHp` });
  if (!isOneOf(value.requiredTire, TIRE_COMPOUNDS)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.requiredTire` });
  if (typeof value.compliant !== 'boolean') return translate(locale, 'backup.fieldInvalid', { where: `${where}.compliant` });
  if (!isOptionalString(value.notes)) return translate(locale, 'backup.fieldInvalid', { where: `${where}.notes` });
  return null;
}

function validateSection(
  candidate: UnknownRecord,
  section: string,
  validateRecord: (value: unknown, index: number, locale: Locale) => string | null,
  idField: string,
  required: boolean,
  locale: Locale,
): string | null {
  const value = candidate[section];
  if (value === undefined) {
    return required ? translate(locale, 'backup.sectionMissing', { section }) : null;
  }
  if (!Array.isArray(value)) return translate(locale, 'backup.sectionNotList', { section });
  if (value.length > MAX_RECORDS_PER_SECTION) {
    return translate(locale, 'backup.sectionTooLarge', { section, count: value.length });
  }
  const seenIds = new Set<string>();
  for (let i = 0; i < value.length; i += 1) {
    const error = validateRecord(value[i], i, locale);
    if (error) return error;
    const id = (value[i] as UnknownRecord)[idField];
    if (typeof id === 'string') {
      if (seenIds.has(id)) {
        return translate(locale, 'backup.duplicateId', { section, index: i, field: idField, id });
      }
      seenIds.add(id);
    }
  }
  return null;
}

export function parseAndValidateBackup(rawJson: string, locale: Locale = 'en'): {
  ok: true;
  payload: BackupPayload;
} | {
  ok: false;
  error: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: translate(locale, 'backup.invalidJson') };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: translate(locale, 'backup.invalidStructure') };
  }

  const candidate = parsed;

  if (!isIntInRange(candidate.schemaVersion, 1, Number.MAX_SAFE_INTEGER)) {
    return { ok: false, error: translate(locale, 'backup.schemaMissing') };
  }
  if (candidate.schemaVersion > SUPPORTED_BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: translate(locale, 'backup.schemaTooNew', {
        found: candidate.schemaVersion,
        supported: SUPPORTED_BACKUP_SCHEMA_VERSION,
      }),
    };
  }

  if (!isNonEmptyString(candidate.datasetVersion)) {
    return { ok: false, error: translate(locale, 'backup.datasetVersionInvalid') };
  }
  if (!isDateString(candidate.exportedAt)) {
    return { ok: false, error: translate(locale, 'backup.exportedAtInvalid') };
  }

  const rulesError = validateRules(candidate.rules, locale);
  if (rulesError) return { ok: false, error: rulesError };

  const sectionChecks: Array<string | null> = [
    validateSection(candidate, 'garageCars', validateGarageCar, 'id', true, locale),
    validateSection(candidate, 'customCatalogCars', validateCatalogCar, 'id', false, locale),
    validateSection(candidate, 'starterLicenses', validateStarterLicense, 'licenseId', true, locale),
    validateSection(candidate, 'eventProgress', validateEventProgress, 'eventId', true, locale),
    validateSection(candidate, 'raceLogs', validateRaceLog, 'id', true, locale),
    validateSection(candidate, 'specRaceLogs', validateSpecRaceLog, 'id', false, locale),
  ];
  for (const error of sectionChecks) {
    if (error) return { ok: false, error };
  }

  const payload = candidate as unknown as BackupPayload;
  return { ok: true, payload: normalizeImportedPayload(payload) };
}

/**
 * Old backups (pre parts/advisor) lack newer optional fields. Backfill
 * defaults on import so Garage/Licenses render exactly like fresh data:
 * missing fields must never leak into layout or logic as undefined.
 * Import never restores UI preferences (language/tab live outside the
 * backup), so it cannot resurrect an old interface by itself.
 */
export function normalizeImportedPayload(payload: BackupPayload): BackupPayload {
  return {
    ...payload,
    customCatalogCars: payload.customCatalogCars ?? [],
    specRaceLogs: payload.specRaceLogs ?? [],
    garageCars: payload.garageCars.map((car) => ({
      ...car,
      nickname: car.nickname?.trim() ? car.nickname.trim() : undefined,
      currentTorqueNm: car.currentTorqueNm ?? null,
      upgrades: {
        intake: false,
        turboStage: car.upgrades.turboOrSupercharger ? 2 : 0,
        supercharger: false,
        intercooler: 'stock' as const,
        brakes: false,
        lsd: 'stock' as const,
        clutchStage: 0 as const,
        flywheelStage: 0 as const,
        suspensionLevel: car.upgrades.suspension ? ('full' as const) : ('stock' as const),
        transmissionLevel: car.upgrades.customTransmission ? ('full' as const) : ('stock' as const),
        brakeController: false,
        carbonDriveshaft: false,
        portPolish: false,
        engineBalancing: false,
        displacementUp: false,
        rollCage: false,
        rigidity: false,
        vcdController: false,
        ...car.upgrades,
      },
    })),
  };
}

// ---------------------------------------------------------------------------
// Export backup
//
// Su web: Blob + download via anchor.
// Su Capacitor Android/iOS l'anchor download nella WebView in genere non
// salva nulla: si scrive il file in cache con @capacitor/filesystem e lo si
// consegna all'utente con il foglio di condivisione (@capacitor/share),
// da cui può salvarlo su Drive/Files o inviarlo dove vuole.
// ---------------------------------------------------------------------------

export function backupFileName(prefix = 'gt4-spec-ii-nuzlocke-backup'): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `${prefix}-${stamp}.json`;
}

function downloadBackupOnWeb(payload: BackupPayload, fileName: string): void {
  const blob = new Blob([serializeBackup(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  // Revoca differita: alcuni browser annullano il download se l'URL muore subito.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export type BackupExportResult =
  | { method: 'web-download'; fileName: string }
  | { method: 'native-share'; fileName: string }
  | { method: 'native-share-cancelled'; fileName: string };

/**
 * Esporta il backup nel modo giusto per la piattaforma.
 * Su nativo, se l'utente annulla il foglio di condivisione il risultato è
 * 'native-share-cancelled' (non un errore): chi chiama decide se procedere.
 * Gli altri fallimenti vengono lanciati come Error con messaggio leggibile.
 */
export async function exportBackupFile(
  payload: BackupPayload,
  fileName: string = backupFileName(),
  locale: Locale = 'en',
): Promise<BackupExportResult> {
  const { Capacitor } = await import('@capacitor/core');

  if (!Capacitor.isNativePlatform()) {
    downloadBackupOnWeb(payload, fileName);
    return { method: 'web-download', fileName };
  }

  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);

  let uri: string;
  try {
    const written = await Filesystem.writeFile({
      path: fileName,
      data: serializeBackup(payload),
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    uri = written.uri;
  } catch (err) {
    throw new Error(
      translate(locale, 'backup.writeFailed', {
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }

  try {
    await Share.share({
      title: translate(locale, 'backup.shareTitle'),
      text: translate(locale, 'backup.shareText'),
      files: [uri],
      dialogTitle: translate(locale, 'backup.shareDialogTitle'),
    });
    return { method: 'native-share', fileName };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/cancel/i.test(message)) {
      return { method: 'native-share-cancelled', fileName };
    }
    throw new Error(translate(locale, 'backup.shareFailed', { error: message }));
  }
}

/**
 * @deprecated Usa exportBackupFile: su Capacitor Android il download via
 * anchor non salva il file. Mantenuta per compatibilità, solo web.
 */
export function downloadBackupFile(payload: BackupPayload): void {
  downloadBackupOnWeb(payload, backupFileName());
}
