import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import {
  buildBackupPayload,
  parseAndValidateBackup,
  serializeBackup,
} from '../src/db/backup';
import {
  createGarageCarFromCatalog,
  createInitialStarterLicenses,
  DEFAULT_NUZLOCKE_RULES,
} from '../src/domain/nuzlockeRules';
import {
  buildSpecField,
  createSpecRaceLog,
  evaluateSpecCompliance,
  eventTargetKgPerHp,
} from '../src/domain/specRace';
import type { GarageCar } from '../src/domain/types';

function findCar(manufacturer: string, name: string, year: number) {
  const car = CATALOG_CARS.find(
    (c) => c.manufacturer === manufacturer && (c.name === name || c.name.includes(` ${name} `) || c.name.endsWith(` ${name}`)) && c.year === year,
  );
  if (!car) throw new Error(`catalog car not found: ${manufacturer} ${name} ${year}`);
  return car;
}

/** Loris's real team (Dec 2026): fabiuz, mazdina, forte, JGTC giapan. */
function lorisGarage(): GarageCar[] {
  const team: Array<[string, string, number, string]> = [
    ['Peugeot', '106 S16', 2003, 'fabiuz'],
    ['Mazda', 'RX-7 Type-RS', 1998, 'mazdina'],
    ['Mercedes-Benz', 'SL600', 2004, 'forte'],
    ['Honda', 'NSX (ARTA JGTC)', 2000, 'JGTC giapan'],
  ];
  return team.map(([make, name, year, nickname], i) => {
    const car = createGarageCarFromCatalog(findCar(make, name, year), 'starter_B', {
      id: `loris-${i}`,
      nickname,
    });
    car.frontTire = 'S2_SportsMedium';
    car.rearTire = 'S2_SportsMedium';
    return car;
  });
}

describe('Spec Race BoP', () => {
  it('levels Loris garage around a free target with honest deltas', () => {
    const field = buildSpecField({
      garage: lorisGarage(),
      catalog: CATALOG_CARS,
      targetKgPerHp: 4.86, // mazdina: 1279 kg / 263 HP
      requiredTire: 'S2_SportsMedium',
    });
    expect(field.bandPct).toBe(10);
    expect(field.garage).toHaveLength(4);
    const byNick = new Map(field.garage.map((e) => [e.garageCar.nickname, e]));
    expect(byNick.get('mazdina')!.inBand).toBe(true);
    expect(Math.abs(byNick.get('mazdina')!.deltaPct!)).toBeLessThan(1);
    // fabiuz 8.12 kg/HP and JGTC 2.35 kg/HP are honestly out of band.
    expect(byNick.get('fabiuz')!.inBand).toBe(false);
    expect(byNick.get('fabiuz')!.deltaPct!).toBeGreaterThan(50);
    expect(byNick.get('JGTC giapan')!.inBand).toBe(false);
    expect(byNick.get('JGTC giapan')!.deltaPct!).toBeLessThan(-40);
    // Sorted by closeness to target.
    expect(field.garage[0].garageCar.nickname).toBe('mazdina');
    // Catalog suggestions are all inside the declared band, stock specs.
    expect(field.catalogSuggestions.length).toBeGreaterThan(0);
    for (const s of field.catalogSuggestions) {
      expect(Math.abs(s.deltaPct)).toBeLessThanOrEqual(10);
    }
  });

  it('derives the target from an event typical opponent when present', () => {
    const withTarget = GAME_EVENTS.filter((e) => eventTargetKgPerHp(e) !== null);
    expect(withTarget.length).toBeGreaterThan(0);
    const ev = withTarget[0];
    const target = eventTargetKgPerHp(ev)!;
    expect(target).toBeCloseTo(
      ev.typicalOpponentWeightKg! / ev.typicalOpponentHp!,
      1,
    );
    const field = buildSpecField({
      garage: lorisGarage(),
      catalog: CATALOG_CARS,
      targetKgPerHp: target,
      requiredTire: 'S2_SportsMedium',
      event: ev,
    });
    for (const entry of field.garage) {
      expect(entry.estimatedASpecPoints).not.toBeNull();
    }
  });
});

describe('Spec Race compliance', () => {
  it('allows suspension/transmission/LSD/brakes, flags power parts', () => {
    const [fabiuz] = lorisGarage();
    fabiuz.upgrades.suspensionLevel = 'full';
    fabiuz.upgrades.transmissionLevel = 'close';
    fabiuz.upgrades.lsd = '1.5way';
    fabiuz.upgrades.brakes = true;
    const ok = evaluateSpecCompliance(fabiuz, 'S2_SportsMedium');
    expect(ok.compliant).toBe(true);
    expect(ok.allowedInstalled).toEqual(
      expect.arrayContaining(['suspension', 'transmission', 'lsd', 'brakes']),
    );
    expect(ok.allowedMissing).toHaveLength(0);

    fabiuz.upgrades.turboStage = 2;
    fabiuz.upgrades.weightReductionStage = 1;
    fabiuz.upgrades.wingDownforce = true;
    const bad = evaluateSpecCompliance(fabiuz, 'S2_SportsMedium');
    expect(bad.compliant).toBe(false);
    expect(bad.forbiddenInstalled).toEqual(
      expect.arrayContaining(['turbo', 'weightReduction', 'wing']),
    );
  });

  it('mandatory tire must match front and rear', () => {
    const [, mazdina] = lorisGarage();
    mazdina.rearTire = 'N3_Street';
    const res = evaluateSpecCompliance(mazdina, 'S2_SportsMedium');
    expect(res.tireOk).toBe(false);
    expect(res.compliant).toBe(false);
    expect(res.allowedMissing).toContain('suspension');
  });
});

describe('Spec Race log + backup', () => {
  it('records separately and round-trips through backup; old backups import', () => {
    const garage = lorisGarage();
    const entry = createSpecRaceLog({
      event: null,
      freeTargetLabel: 'Free target 4.86 kg/HP',
      garageCar: garage[1],
      carLabel: 'mazdina',
      position: 2,
      targetKgPerHp: 4.86,
      requiredTire: 'S2_SportsMedium',
      compliant: true,
      now: new Date('2026-12-29T14:00:00Z'),
    });
    expect(entry.eventId).toBeUndefined();

    const payload = buildBackupPayload({
      rules: DEFAULT_NUZLOCKE_RULES,
      garageCars: garage,
      starterLicenses: createInitialStarterLicenses(),
      eventProgress: [],
      raceLogs: [],
      specRaceLogs: [entry],
    });
    const parsed = parseAndValidateBackup(serializeBackup(payload));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.specRaceLogs).toHaveLength(1);
      expect(parsed.payload.specRaceLogs![0].carLabel).toBe('mazdina');
      // Nuzlocke state untouched by the spec log.
      expect(parsed.payload.raceLogs).toHaveLength(0);
      expect(parsed.payload.garageCars.every((c) => c.status === 'alive')).toBe(true);
    }

    // Old backup without specRaceLogs still imports, normalised to [].
    const old = JSON.parse(serializeBackup(payload)) as Record<string, unknown>;
    delete old.specRaceLogs;
    const parsedOld = parseAndValidateBackup(JSON.stringify(old));
    expect(parsedOld.ok).toBe(true);
    if (parsedOld.ok) expect(parsedOld.payload.specRaceLogs).toEqual([]);
  });
});
