import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import {
  applyRaceResult,
  createGarageCarFromCatalog,
  deleteRaceLog,
  DEFAULT_NUZLOCKE_RULES,
  updateRaceLog,
} from '../src/domain/nuzlockeRules';
import { computeEffectiveSpecs } from '../src/domain/parts';
import { analyzeCarForEvent } from '../src/domain/raceEngineer';
import { buildBackupPayload, parseAndValidateBackup, serializeBackup } from '../src/db/backup';
import { createInitialStarterLicenses } from '../src/domain/nuzlockeRules';

const fabiuzCatalog = CATALOG_CARS.find((c) => c.name.includes('106 S16')) ?? CATALOG_CARS[0];

describe('installed parts change effective specs', () => {
  it('turbo + weight reduction raise HP, lower weight and kg/HP', () => {
    const stock = createGarageCarFromCatalog(fabiuzCatalog, 'starter_B', { nickname: 'fabiuz' });
    const tuned = {
      ...stock,
      frontTire: 'S1_SportsHard' as const,
      rearTire: 'S1_SportsHard' as const,
      upgrades: { ...stock.upgrades, turboStage: 2 as const, turboOrSupercharger: true, weightReductionStage: 2 as const, ecuChip: true },
    };
    const a = computeEffectiveSpecs(stock, fabiuzCatalog);
    const b = computeEffectiveSpecs(tuned, fabiuzCatalog);
    expect(b.effectiveHp!).toBeGreaterThan(a.effectiveHp!);
    expect(b.effectiveWeightKg!).toBeLessThan(a.effectiveWeightKg!);
    expect(b.kgPerHp!).toBeLessThan(a.kgPerHp!);
    expect(b.partsHpRange![0]).toBeLessThan(b.partsHpRange![1]);
  });

  it('torque is unknown without user value, estimated with one', () => {
    const stock = createGarageCarFromCatalog(fabiuzCatalog, 'starter_B');
    expect(computeEffectiveSpecs(stock, fabiuzCatalog).torqueNm).toBeNull();
    const withTorque = { ...stock, currentTorqueNm: 145, upgrades: { ...stock.upgrades, ecuChip: true } };
    const specs = computeEffectiveSpecs(withTorque, fabiuzCatalog);
    expect(specs.torqueNm!).toBeGreaterThan(145);
    expect(specs.torqueEstimated).toBe(true);
  });

  it('manual override wins over part estimates', () => {
    const stock = createGarageCarFromCatalog(fabiuzCatalog, 'starter_B');
    const manual = { ...stock, currentHp: 200, currentWeightKg: 900, specsManualOverride: true,
      upgrades: { ...stock.upgrades, turboStage: 4 as const, turboOrSupercharger: true } };
    const specs = computeEffectiveSpecs(manual, fabiuzCatalog);
    expect(specs.effectiveHp).toBe(200);
    expect(specs.effectiveWeightKg).toBe(900);
  });

  it('A-Spec estimate drops when parts/tires improve the car', () => {
    const event = GAME_EVENTS.find((e) => e.typicalOpponentHp !== null)!;
    const stock = createGarageCarFromCatalog(fabiuzCatalog, 'starter_B');
    const tuned = { ...stock, frontTire: 'S3_SportsSoft' as const,
      upgrades: { ...stock.upgrades, turboStage: 2 as const, turboOrSupercharger: true, weightReductionStage: 2 as const } };
    const a = analyzeCarForEvent({ garageCar: stock, catalogCar: fabiuzCatalog, event });
    const b = analyzeCarForEvent({ garageCar: tuned, catalogCar: fabiuzCatalog, event });
    expect(b.estimatedASpecPoints!).toBeLessThan(a.estimatedASpecPoints!);
  });
});

describe('record race done with car used', () => {
  it('records completion without position/points and undo recomputes', () => {
    const car = createGarageCarFromCatalog(fabiuzCatalog, 'starter_B', { nickname: 'fabiuz' });
    const event = GAME_EVENTS[0];
    const res = applyRaceResult({
      garage: [car], eventProgress: [], raceLogs: [], event,
      garageCarId: car.id, catalogCarName: fabiuzCatalog.name,
      rules: DEFAULT_NUZLOCKE_RULES, markEventCompleted: true,
    });
    expect(res.logEntry.carLabel).toContain('fabiuz');
    expect(res.logEntry.position).toBeUndefined();
    expect(res.eventProgress[0].completed).toBe(true);
    expect(res.eventProgress[0].completedWithCarId).toBe(car.id);
    expect(res.eventProgress[0].attempts).toBe(1);

    const undone = deleteRaceLog({ garage: res.garage, eventProgress: res.eventProgress, raceLogs: res.raceLogs, logId: res.logEntry.id });
    expect(undone.raceLogs).toHaveLength(0);
    expect(undone.eventProgress[0].completed).toBe(false);
    expect(undone.eventProgress[0].attempts).toBe(0);
  });

  it('correcting position/points updates best values', () => {
    const car = createGarageCarFromCatalog(fabiuzCatalog, 'starter_B');
    const event = GAME_EVENTS[0];
    const res = applyRaceResult({
      garage: [car], eventProgress: [], raceLogs: [], event,
      garageCarId: car.id, catalogCarName: fabiuzCatalog.name,
      position: 1, aspecPoints: 90, rules: DEFAULT_NUZLOCKE_RULES,
    });
    const fixed = updateRaceLog({ eventProgress: res.eventProgress, raceLogs: res.raceLogs,
      logId: res.logEntry.id, position: 1, aspecPoints: 135, rules: DEFAULT_NUZLOCKE_RULES });
    expect(fixed.eventProgress[0].bestASpecPoints).toBe(135);
    expect(fixed.raceLogs[0].aspecPoints).toBe(135);
  });
});

describe('backup roundtrip with parts and race logs', () => {
  it('new fields survive export/import; old backups still import', () => {
    const car = { ...createGarageCarFromCatalog(fabiuzCatalog, 'starter_B', { nickname: 'fabiuz' }),
      currentTorqueNm: 145,
      upgrades: { ...createGarageCarFromCatalog(fabiuzCatalog, 'starter_B').upgrades, turboStage: 2 as const, lsd: '1.5way' as const, intake: true } };
    const payload = buildBackupPayload({
      rules: DEFAULT_NUZLOCKE_RULES, garageCars: [car], customCatalogCars: [],
      starterLicenses: createInitialStarterLicenses(),
      eventProgress: [{ eventId: GAME_EVENTS[0].id, completed: true, attempts: 1, completedWithCarId: car.id }],
      raceLogs: [{ id: 'log-1', timestamp: new Date().toISOString(), eventId: GAME_EVENTS[0].id,
        eventName: GAME_EVENTS[0].name, garageCarId: car.id, carLabel: 'fabiuz',
        isChampionship: false, outcome: 'win', causedElimination: false }],
    });
    const parsed = parseAndValidateBackup(serializeBackup(payload));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.garageCars[0].upgrades.turboStage).toBe(2);
      expect(parsed.payload.raceLogs[0].position).toBeUndefined();
    }
    // Old backup: strip new fields entirely.
    const old = JSON.parse(serializeBackup(payload));
    delete old.garageCars[0].currentTorqueNm;
    delete old.garageCars[0].upgrades.turboStage;
    delete old.garageCars[0].upgrades.lsd;
    delete old.garageCars[0].upgrades.intake;
    old.raceLogs[0].position = 1;
    old.raceLogs[0].aspecPoints = 120;
    expect(parseAndValidateBackup(JSON.stringify(old)).ok).toBe(true);
  });
});
