import Dexie, { type Table } from 'dexie';
import type {
  CatalogCar,
  EventProgress,
  GarageCar,
  NuzlockeRules,
  RaceLogEntry,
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
