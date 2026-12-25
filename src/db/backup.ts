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

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Struttura backup non valida.' };
  }

  const candidate = parsed as Partial<BackupPayload>;

  if (typeof candidate.schemaVersion !== 'number' || candidate.schemaVersion < 1) {
    return { ok: false, error: 'schemaVersion mancante o non supportata.' };
  }

  if (!candidate.rules || typeof candidate.rules.maxAliveCars !== 'number') {
    return { ok: false, error: 'Sezione "rules" mancante o non valida.' };
  }

  if (!Array.isArray(candidate.garageCars)) {
    return { ok: false, error: 'Sezione "garageCars" mancante.' };
  }

  if (!Array.isArray(candidate.starterLicenses)) {
    return { ok: false, error: 'Sezione "starterLicenses" mancante.' };
  }

  if (!Array.isArray(candidate.eventProgress)) {
    return { ok: false, error: 'Sezione "eventProgress" mancante.' };
  }

  if (!Array.isArray(candidate.raceLogs)) {
    return { ok: false, error: 'Sezione "raceLogs" mancante.' };
  }

  return {
    ok: true,
    payload: candidate as BackupPayload,
  };
}

export function downloadBackupFile(payload: BackupPayload): void {
  const blob = new Blob([serializeBackup(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const datePart = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `gt4-spec-ii-nuzlocke-backup-${datePart}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
