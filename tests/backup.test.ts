import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import {
  buildBackupPayload,
  parseAndValidateBackup,
  serializeBackup,
  summarizeBackup,
  SUPPORTED_BACKUP_SCHEMA_VERSION,
} from '../src/db/backup';
import {
  createGarageCarFromCatalog,
  createInitialStarterLicenses,
  DEFAULT_NUZLOCKE_RULES,
} from '../src/domain/nuzlockeRules';
import type { BackupPayload } from '../src/domain/types';

function validPayload(): BackupPayload {
  const civic = CATALOG_CARS.find((c) => c.id === 'jp-honda-civic-ek9-97')!;
  return buildBackupPayload({
    rules: DEFAULT_NUZLOCKE_RULES,
    garageCars: [createGarageCarFromCatalog(civic, 'starter_B', { id: 'c1' })],
    starterLicenses: createInitialStarterLicenses(),
    eventProgress: [{ eventId: 'beg-sunday-cup', completed: true, attempts: 1, bestASpecPoints: 105 }],
    raceLogs: [],
  });
}

function mutated(mutate: (payload: Record<string, unknown>) => void): string {
  const payload = JSON.parse(serializeBackup(validPayload())) as Record<string, unknown>;
  mutate(payload);
  return JSON.stringify(payload);
}

describe('Backup & Restore JSON', () => {
  it('esporta e re-importa correttamente un backup valido', () => {
    const json = serializeBackup(validPayload());
    const parsed = parseAndValidateBackup(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.garageCars.length).toBe(1);
      expect(parsed.payload.eventProgress[0].bestASpecPoints).toBe(105);
      expect(parsed.payload.schemaVersion).toBe(1);
    }
  });

  it('rifiuta JSON corrotto o incompleto', () => {
    expect(parseAndValidateBackup('{non valido').ok).toBe(false);
    expect(parseAndValidateBackup('{"schemaVersion":1}').ok).toBe(false);
  });

  it('rifiuta schemaVersion future non supportate', () => {
    const json = mutated((p) => {
      p.schemaVersion = SUPPORTED_BACKUP_SCHEMA_VERSION + 1;
    });
    const parsed = parseAndValidateBackup(json, 'it');
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain('versione più nuova');
  });

  it('rifiuta schemaVersion non intera o minore di 1', () => {
    expect(parseAndValidateBackup(mutated((p) => { p.schemaVersion = 0; })).ok).toBe(false);
    expect(parseAndValidateBackup(mutated((p) => { p.schemaVersion = 1.5; })).ok).toBe(false);
    expect(parseAndValidateBackup(mutated((p) => { p.schemaVersion = '1'; })).ok).toBe(false);
  });

  it('rifiuta regole assurde o incomplete', () => {
    const badMax = mutated((p) => {
      (p.rules as Record<string, unknown>).maxAliveCars = 10_000;
    });
    expect(parseAndValidateBackup(badMax).ok).toBe(false);

    const negativeMax = mutated((p) => {
      (p.rules as Record<string, unknown>).maxAliveCars = -3;
    });
    expect(parseAndValidateBackup(negativeMax).ok).toBe(false);

    const missingFlag = mutated((p) => {
      delete (p.rules as Record<string, unknown>).eliminateOnLoss;
    });
    const parsed = parseAndValidateBackup(missingFlag);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain('rules.eliminateOnLoss');
  });

  it('rifiuta record garage malformati con errore localizzato', () => {
    const badStatus = mutated((p) => {
      (p.garageCars as Array<Record<string, unknown>>)[0].status = 'exploded';
    });
    const parsed = parseAndValidateBackup(badStatus);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain('garageCars[0].status');

    const badUpgrades = mutated((p) => {
      const car = (p.garageCars as Array<Record<string, unknown>>)[0];
      (car.upgrades as Record<string, unknown>).engineStage = 9;
    });
    expect(parseAndValidateBackup(badUpgrades).ok).toBe(false);

    const notAnObject = mutated((p) => {
      p.garageCars = ['non-un-oggetto'];
    });
    expect(parseAndValidateBackup(notAnObject).ok).toBe(false);
  });

  it('rifiuta id duplicati nelle sezioni', () => {
    const dupGarage = mutated((p) => {
      const cars = p.garageCars as unknown[];
      cars.push(cars[0]);
    });
    const parsed = parseAndValidateBackup(dupGarage, 'it');
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain('duplicato');

    const dupLicense = mutated((p) => {
      const licenses = p.starterLicenses as unknown[];
      licenses.push(licenses[0]);
    });
    expect(parseAndValidateBackup(dupLicense).ok).toBe(false);

    const dupEvent = mutated((p) => {
      const progress = p.eventProgress as unknown[];
      progress.push(progress[0]);
    });
    expect(parseAndValidateBackup(dupEvent).ok).toBe(false);
  });

  it('rifiuta sezioni mancanti o non-lista e date non valide', () => {
    expect(parseAndValidateBackup(mutated((p) => { delete p.raceLogs; })).ok).toBe(false);
    expect(parseAndValidateBackup(mutated((p) => { p.garageCars = {}; })).ok).toBe(false);
    expect(parseAndValidateBackup(mutated((p) => { p.exportedAt = 'ieri'; })).ok).toBe(false);
    expect(parseAndValidateBackup(mutated((p) => { delete p.datasetVersion; })).ok).toBe(false);
  });

  it('accetta backup vecchi senza customCatalogCars e li normalizza', () => {
    const json = mutated((p) => {
      delete p.customCatalogCars;
    });
    const parsed = parseAndValidateBackup(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.payload.customCatalogCars).toEqual([]);
  });

  it('valida le auto custom del catalogo quando presenti', () => {
    const civic = CATALOG_CARS.find((c) => c.id === 'jp-honda-civic-ek9-97')!;
    const okJson = mutated((p) => {
      p.customCatalogCars = [{ ...civic, id: 'custom-1' }];
    });
    expect(parseAndValidateBackup(okJson).ok).toBe(true);

    const badJson = mutated((p) => {
      p.customCatalogCars = [{ ...civic, id: 'custom-1', drivetrain: 'hover' }];
    });
    const parsed = parseAndValidateBackup(badJson);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain('customCatalogCars[0].drivetrain');
  });

  it('summarizeBackup riporta conteggi e metadati per la conferma', () => {
    const summary = summarizeBackup(validPayload());
    expect(summary.schemaVersion).toBe(SUPPORTED_BACKUP_SCHEMA_VERSION);
    expect(summary.counts).toEqual({
      garageCars: 1,
      customCatalogCars: 0,
      starterLicenses: 4,
      eventProgress: 1,
      raceLogs: 0,
      specRaceLogs: 0,
    });
    expect(Number.isNaN(Date.parse(summary.exportedAt))).toBe(false);
  });
});

describe('old-format backup import (Loris team shape)', () => {
  it('backfills missing parts fields for 4 cars and 4/4 licenses', () => {
    const payload = validPayload();
    const nicknames = ['fabiuz', 'mazdina', 'forte', 'JGTC giapan'];
    payload.garageCars = nicknames.map((nickname, i) => ({
      ...payload.garageCars[0], id: `c${i}`, nickname,
      upgrades: {
        engineStage: 0, turboOrSupercharger: false, ecuChip: false,
        exhaust: 'stock', weightReductionStage: 0, wingDownforce: false,
        nitrous: false, awdSwapSpecII: false, customTransmission: false,
        suspension: false,
      },
    })) as typeof payload.garageCars;
    payload.starterLicenses = payload.starterLicenses.map((l, i) => ({
      ...l, medal: 'bronze' as const, assignedGarageCarId: `c${i}`,
    }));
    const parsed = parseAndValidateBackup(serializeBackup(payload));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.garageCars).toHaveLength(4);
      expect(parsed.payload.starterLicenses.every((l) => l.medal === 'bronze')).toBe(true);
      for (const car of parsed.payload.garageCars) {
        expect(car.upgrades.turboStage).toBe(0);
        expect(car.upgrades.suspensionLevel).toBe('stock');
        expect(car.upgrades.transmissionLevel).toBe('stock');
        expect(car.currentTorqueNm).toBeNull();
      }
    }
  });
});
