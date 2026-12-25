import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { buildBackupPayload, parseAndValidateBackup, serializeBackup } from '../src/db/backup';
import {
  createGarageCarFromCatalog,
  createInitialStarterLicenses,
  DEFAULT_NUZLOCKE_RULES,
} from '../src/domain/nuzlockeRules';

describe('Backup & Restore JSON', () => {
  it('esporta e re-importa correttamente un backup valido', () => {
    const civic = CATALOG_CARS.find((c) => c.id === 'jp-honda-civic-ek9-97')!;
    const payload = buildBackupPayload({
      rules: DEFAULT_NUZLOCKE_RULES,
      garageCars: [createGarageCarFromCatalog(civic, 'starter_B', { id: 'c1' })],
      starterLicenses: createInitialStarterLicenses(),
      eventProgress: [{ eventId: 'beg-sunday-cup', completed: true, attempts: 1, bestASpecPoints: 105 }],
      raceLogs: [],
    });

    const json = serializeBackup(payload);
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
});
