import Dexie, { type Table } from 'dexie';
import type {
  CatalogCar,
  EventProgress,
  GarageCar,
  NuzlockeRules,
  RaceLogEntry,
  SpecRaceLogEntry,
  StarterLicenseProgress,
} from '../domain/types';

export interface MetaRecord {
  key: string;
  value: string | number;
}

export interface RulesRecord extends NuzlockeRules {
  id: 'active';
}

export class Gt4NuzlockeDB extends Dexie {
  meta!: Table<MetaRecord, string>;
  rules!: Table<RulesRecord, string>;
  garageCars!: Table<GarageCar, string>;
  customCatalogCars!: Table<CatalogCar, string>;
  starterLicenses!: Table<StarterLicenseProgress, string>;
  eventProgress!: Table<EventProgress, string>;
  raceLogs!: Table<RaceLogEntry, string>;
  specRaceLogs!: Table<SpecRaceLogEntry, string>;

  constructor() {
    super('gt4-spec-ii-nuzlocke-db');

    this.version(1).stores({
      meta: 'key',
      rules: 'id',
      garageCars: 'id, catalogCarId, status, source',
      starterLicenses: 'licenseId',
      eventProgress: 'eventId, completed',
      raceLogs: 'id, timestamp, eventId, garageCarId, outcome',
    });

    // v3: installed parts / race recording fields are optional on records,
    // so the store layout is unchanged; the upgrade backfills defaults so
    // old saves behave exactly as before.
    this.version(3)
      .stores({
        meta: 'key',
        rules: 'id',
        garageCars: 'id, catalogCarId, status, source',
        customCatalogCars: 'id, manufacturer, region, drivetrain',
        starterLicenses: 'licenseId',
        eventProgress: 'eventId, completed',
        raceLogs: 'id, timestamp, eventId, garageCarId, outcome',
      })
      .upgrade(async (tx) => {
        await tx
          .table('garageCars')
          .toCollection()
          .modify((car: GarageCar) => {
            car.currentTorqueNm = car.currentTorqueNm ?? null;
            car.upgrades = { intake: false, turboStage: car.upgrades.turboOrSupercharger ? 2 : 0, supercharger: false, intercooler: 'stock', brakes: false, lsd: 'stock', clutchStage: 0, flywheelStage: 0, ...car.upgrades };
          });
      });

    // v4 (v1.5.0): Spec Race log, separate from the Nuzlocke race log.
    this.version(4).stores({
      meta: 'key',
      rules: 'id',
      garageCars: 'id, catalogCarId, status, source',
      customCatalogCars: 'id, manufacturer, region, drivetrain',
      starterLicenses: 'licenseId',
      eventProgress: 'eventId, completed',
      raceLogs: 'id, timestamp, eventId, garageCarId, outcome',
      specRaceLogs: 'id, timestamp, eventId, garageCarId',
    });

    this.version(2).stores({
      meta: 'key',
      rules: 'id',
      garageCars: 'id, catalogCarId, status, source',
      customCatalogCars: 'id, manufacturer, region, drivetrain',
      starterLicenses: 'licenseId',
      eventProgress: 'eventId, completed',
      raceLogs: 'id, timestamp, eventId, garageCarId, outcome',
    });
  }
}

export const db = new Gt4NuzlockeDB();
