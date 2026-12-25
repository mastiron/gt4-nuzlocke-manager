import { DATASET_META } from '../data/meta';
import type {
  BackupPayload,
  CatalogCar,
  EventProgress,
  GarageCar,
  NuzlockeRules,
  RaceLogEntry,
  StarterLicenseProgress,
} from '../domain/types';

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
const DRIVETRAINS = ['FF', 'FR', 'MR', 'RR', '4WD'] as const;
const ASPIRATIONS = ['NA', 'Turbo', 'Supercharged', 'Electric', 'Hybrid'] as const;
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

function validateRules(value: unknown): string | null {
  if (!isRecord(value)) return 'Sezione "rules" mancante o non valida.';
  if (!isIntInRange(value.maxAliveCars, 1, 20)) {
    return 'rules.maxAliveCars deve essere un intero tra 1 e 20.';
  }
  if (!isIntInRange(value.minASpecPoints, 1, 200)) {
    return 'rules.minASpecPoints deve essere un intero tra 1 e 200.';
  }
  if (
    !Array.isArray(value.requireStarterLicenses) ||
    !value.requireStarterLicenses.every((id) => isOneOf(id, STARTER_LICENSE_IDS)) ||
    new Set(value.requireStarterLicenses).size !== value.requireStarterLicenses.length
  ) {
    return 'rules.requireStarterLicenses deve contenere solo patenti B/A/IB/IA senza duplicati.';
  }
  for (const field of [
    'eliminateOnLoss',
    'eliminateOnBelowMinASpec',
    'allowFreeDealership',
    'onePrizePerEvent',
  ] as const) {
    if (typeof value[field] !== 'boolean') return `rules.${field} deve essere true o false.`;
  }
  return null;
}

function validateUpgrades(value: unknown, where: string): string | null {
  if (!isRecord(value)) return `${where}.upgrades mancante o non valido.`;
  if (!isIntInRange(value.engineStage, 0, 3)) return `${where}.upgrades.engineStage deve essere 0-3.`;
  if (!isIntInRange(value.weightReductionStage, 0, 3)) {
    return `${where}.upgrades.weightReductionStage deve essere 0-3.`;
  }
  if (!isOneOf(value.exhaust, EXHAUST_TYPES)) return `${where}.upgrades.exhaust non valido.`;
  for (const field of [
    'turboOrSupercharger',
    'ecuChip',
    'wingDownforce',
    'nitrous',
    'awdSwapSpecII',
    'customTransmission',
    'suspension',
  ] as const) {
    if (typeof value[field] !== 'boolean') return `${where}.upgrades.${field} deve essere true o false.`;
  }
  return null;
}

function validateGarageCar(value: unknown, index: number): string | null {
  const where = `garageCars[${index}]`;
  if (!isRecord(value)) return `${where} non è un oggetto valido.`;
  if (!isNonEmptyString(value.id)) return `${where}.id mancante.`;
  if (!isNonEmptyString(value.catalogCarId)) return `${where}.catalogCarId mancante.`;
  if (!isOneOf(value.source, ACQUISITION_SOURCES)) return `${where}.source non valido.`;
  if (!isOneOf(value.status, GARAGE_STATUSES)) return `${where}.status non valido (alive/dead/retired).`;
  if (!isDateString(value.acquiredAt)) return `${where}.acquiredAt non è una data valida.`;
  if (value.eliminatedAt !== undefined && !isDateString(value.eliminatedAt)) {
    return `${where}.eliminatedAt non è una data valida.`;
  }
  if (!isNullablePositiveNumber(value.currentHp)) return `${where}.currentHp deve essere un numero positivo o null.`;
  if (!isNullablePositiveNumber(value.currentWeightKg)) {
    return `${where}.currentWeightKg deve essere un numero positivo o null.`;
  }
  if (!isOneOf(value.frontTire, TIRE_COMPOUNDS)) return `${where}.frontTire non valido.`;
  if (!isOneOf(value.rearTire, TIRE_COMPOUNDS)) return `${where}.rearTire non valido.`;
  if (!isFiniteNumber(value.downforceLevel) || value.downforceLevel < 0 || value.downforceLevel > 100) {
    return `${where}.downforceLevel deve essere tra 0 e 100.`;
  }
  for (const field of ['nickname', 'sourceDetail', 'eliminationReason', 'notes'] as const) {
    if (!isOptionalString(value[field])) return `${where}.${field} deve essere una stringa.`;
  }
  return validateUpgrades(value.upgrades, where);
}

function validateCatalogCar(value: unknown, index: number): string | null {
  const where = `customCatalogCars[${index}]`;
  if (!isRecord(value)) return `${where} non è un oggetto valido.`;
  if (!isNonEmptyString(value.id)) return `${where}.id mancante.`;
  if (!isNonEmptyString(value.name)) return `${where}.name mancante.`;
  if (!isNonEmptyString(value.manufacturer)) return `${where}.manufacturer mancante.`;
  if (!isIntInRange(value.year, 1900, 2100)) return `${where}.year deve essere un anno plausibile.`;
  if (!isOneOf(value.region, REGIONS)) return `${where}.region non valido.`;
  if (!isOneOf(value.drivetrain, DRIVETRAINS)) return `${where}.drivetrain non valido.`;
  if (!isOneOf(value.aspiration, ASPIRATIONS)) return `${where}.aspiration non valido.`;
  if (!isOneOf(value.carClass, CAR_CLASSES)) return `${where}.carClass non valido.`;
  if (!isNullablePositiveNumber(value.baseHp)) return `${where}.baseHp deve essere un numero positivo o null.`;
  if (!isNullablePositiveNumber(value.baseWeightKg)) {
    return `${where}.baseWeightKg deve essere un numero positivo o null.`;
  }
  if (!isOneOf(value.verificationStatus, VERIFICATION_STATUSES)) {
    return `${where}.verificationStatus non valido.`;
  }
  if (typeof value.sourceNote !== 'string') return `${where}.sourceNote deve essere una stringa.`;
  return null;
}

function validateStarterLicense(value: unknown, index: number): string | null {
  const where = `starterLicenses[${index}]`;
  if (!isRecord(value)) return `${where} non è un oggetto valido.`;
  if (!isOneOf(value.licenseId, STARTER_LICENSE_IDS)) return `${where}.licenseId non valido (B/A/IB/IA).`;
  if (!isOneOf(value.medal, MEDAL_TIERS)) return `${where}.medal non valido.`;
  if (!isOptionalString(value.assignedGarageCarId)) return `${where}.assignedGarageCarId deve essere una stringa.`;
  if (value.completedAt !== undefined && !isDateString(value.completedAt)) {
    return `${where}.completedAt non è una data valida.`;
  }
  return null;
}

function validateEventProgress(value: unknown, index: number): string | null {
  const where = `eventProgress[${index}]`;
  if (!isRecord(value)) return `${where} non è un oggetto valido.`;
  if (!isNonEmptyString(value.eventId)) return `${where}.eventId mancante.`;
  if (typeof value.completed !== 'boolean') return `${where}.completed deve essere true o false.`;
  if (!isIntInRange(value.attempts, 0, 100_000)) return `${where}.attempts deve essere un intero >= 0.`;
  if (value.bestPosition !== undefined && !isIntInRange(value.bestPosition, 1, 100)) {
    return `${where}.bestPosition deve essere un intero >= 1.`;
  }
  if (
    value.bestASpecPoints !== undefined &&
    (!isFiniteNumber(value.bestASpecPoints) || value.bestASpecPoints < 0)
  ) {
    return `${where}.bestASpecPoints deve essere un numero >= 0.`;
  }
  if (!isOptionalString(value.prizeClaimedCarId)) return `${where}.prizeClaimedCarId deve essere una stringa.`;
  if (value.completedAt !== undefined && !isDateString(value.completedAt)) {
    return `${where}.completedAt non è una data valida.`;
  }
  return null;
}

function validateRaceLog(value: unknown, index: number): string | null {
  const where = `raceLogs[${index}]`;
  if (!isRecord(value)) return `${where} non è un oggetto valido.`;
  if (!isNonEmptyString(value.id)) return `${where}.id mancante.`;
  if (!isDateString(value.timestamp)) return `${where}.timestamp non è una data valida.`;
  if (!isNonEmptyString(value.eventId)) return `${where}.eventId mancante.`;
  if (!isNonEmptyString(value.eventName)) return `${where}.eventName mancante.`;
  if (!isNonEmptyString(value.garageCarId)) return `${where}.garageCarId mancante.`;
  if (!isNonEmptyString(value.carLabel)) return `${where}.carLabel mancante.`;
  if (!isIntInRange(value.position, 1, 100)) return `${where}.position deve essere un intero >= 1.`;
  if (!isFiniteNumber(value.aspecPoints) || value.aspecPoints < 0) {
    return `${where}.aspecPoints deve essere un numero >= 0.`;
  }
  if (typeof value.isChampionship !== 'boolean') return `${where}.isChampionship deve essere true o false.`;
  if (!isOneOf(value.outcome, RACE_OUTCOMES)) return `${where}.outcome non valido (win/loss/dnf).`;
  if (typeof value.causedElimination !== 'boolean') {
    return `${where}.causedElimination deve essere true o false.`;
  }
  for (const field of ['championshipName', 'notes'] as const) {
    if (!isOptionalString(value[field])) return `${where}.${field} deve essere una stringa.`;
  }
  return null;
}

function validateSection(
  candidate: UnknownRecord,
  section: string,
  validateRecord: (value: unknown, index: number) => string | null,
  idField: string,
  required: boolean,
): string | null {
  const value = candidate[section];
  if (value === undefined) {
    return required ? `Sezione "${section}" mancante.` : null;
  }
  if (!Array.isArray(value)) return `Sezione "${section}" non è una lista.`;
  if (value.length > MAX_RECORDS_PER_SECTION) {
    return `Sezione "${section}" troppo grande (${value.length} record): file non plausibile come backup.`;
  }
  const seenIds = new Set<string>();
  for (let i = 0; i < value.length; i += 1) {
    const error = validateRecord(value[i], i);
    if (error) return error;
    const id = (value[i] as UnknownRecord)[idField];
    if (typeof id === 'string') {
      if (seenIds.has(id)) return `${section}[${i}].${idField} duplicato: "${id}".`;
      seenIds.add(id);
    }
  }
  return null;
}

export function parseAndValidateBackup(rawJson: string): {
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
    return { ok: false, error: 'File JSON non valido o corrotto.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Struttura backup non valida.' };
  }

  const candidate = parsed;

  if (!isIntInRange(candidate.schemaVersion, 1, Number.MAX_SAFE_INTEGER)) {
    return { ok: false, error: 'schemaVersion mancante o non supportata.' };
  }
  if (candidate.schemaVersion > SUPPORTED_BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error:
        `Backup creato da una versione più nuova dell'app (schemaVersion ${candidate.schemaVersion}, ` +
        `supportata fino alla ${SUPPORTED_BACKUP_SCHEMA_VERSION}). Aggiorna l'app prima di importarlo.`,
    };
  }

  if (!isNonEmptyString(candidate.datasetVersion)) {
    return { ok: false, error: 'datasetVersion mancante o non valida.' };
  }
  if (!isDateString(candidate.exportedAt)) {
    return { ok: false, error: 'exportedAt mancante o non è una data valida.' };
  }

  const rulesError = validateRules(candidate.rules);
  if (rulesError) return { ok: false, error: rulesError };

  const sectionChecks: Array<string | null> = [
    validateSection(candidate, 'garageCars', validateGarageCar, 'id', true),
    validateSection(candidate, 'customCatalogCars', validateCatalogCar, 'id', false),
    validateSection(candidate, 'starterLicenses', validateStarterLicense, 'licenseId', true),
    validateSection(candidate, 'eventProgress', validateEventProgress, 'eventId', true),
    validateSection(candidate, 'raceLogs', validateRaceLog, 'id', true),
  ];
  for (const error of sectionChecks) {
    if (error) return { ok: false, error };
  }

  const payload = candidate as unknown as BackupPayload;
  return {
    ok: true,
    payload: {
      ...payload,
      // Backup vecchi potrebbero non avere la sezione: normalizza a lista vuota.
      customCatalogCars: payload.customCatalogCars ?? [],
    },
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
      `Impossibile scrivere il file di backup sul dispositivo: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  try {
    await Share.share({
      title: 'Backup GT4 Spec II Nuzlocke',
      text: 'Backup JSON della run GT4 Spec II Nuzlocke',
      files: [uri],
      dialogTitle: 'Salva o condividi il backup',
    });
    return { method: 'native-share', fileName };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/cancel/i.test(message)) {
      return { method: 'native-share-cancelled', fileName };
    }
    throw new Error(`Condivisione del backup non riuscita: ${message}`);
  }
}

/**
 * @deprecated Usa exportBackupFile: su Capacitor Android il download via
 * anchor non salva il file. Mantenuta per compatibilità, solo web.
 */
export function downloadBackupFile(payload: BackupPayload): void {
  downloadBackupOnWeb(payload, backupFileName());
}
