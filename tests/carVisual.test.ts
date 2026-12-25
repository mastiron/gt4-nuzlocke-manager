import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import {
  groupCarsByManufacturer,
  groupEventsByCategory,
  inferCarBodyType,
  manufacturerHue,
  manufacturerInitials,
  nextPendingEvent,
} from '../src/domain/carVisual';
import {
  clampOnboardingStep,
  markOnboardingDone,
  ONBOARDING_STEPS,
  ONBOARDING_STORAGE_KEY,
  readOnboardingDone,
  shouldShowOnboarding,
} from '../src/domain/onboarding';
import type { CatalogCar } from '../src/domain/types';

function car(partial: Partial<CatalogCar>): CatalogCar {
  return {
    id: 'test-car',
    name: 'Test Car',
    manufacturer: 'Nissan',
    year: 2000,
    region: 'JP',
    drivetrain: 'FR',
    aspiration: 'NA',
    carClass: 'Normal',
    baseHp: null,
    baseWeightKg: null,
    verificationStatus: 'partial',
    sourceNote: 'test',
    ...partial,
  };
}

describe('groupCarsByManufacturer', () => {
  it('groups every catalog car exactly once, biggest makes first', () => {
    const groups = groupCarsByManufacturer(CATALOG_CARS);
    const total = groups.reduce((n, g) => n + g.cars.length, 0);
    expect(total).toBe(CATALOG_CARS.length);
    expect(groups[0].cars.length).toBeGreaterThanOrEqual(groups[groups.length - 1].cars.length);
    const nissan = groups.find((g) => g.manufacturer === 'Nissan');
    expect(nissan?.cars.length).toBeGreaterThan(0);
    expect(nissan?.initials).toBe('NI');
  });

  it('initials and hue are deterministic', () => {
    expect(manufacturerInitials('Aston Martin')).toBe('AM');
    expect(manufacturerInitials('BMW')).toBe('BM');
    expect(manufacturerHue('Nissan')).toBe(manufacturerHue('Nissan'));
    expect(manufacturerHue('Nissan')).toBeGreaterThanOrEqual(0);
    expect(manufacturerHue('Nissan')).toBeLessThan(360);
  });
});

describe('inferCarBodyType', () => {
  it('dataset flags win over name keywords', () => {
    expect(inferCarBodyType(car({ isTruck: true, name: 'Nissan Skyline Truck' }))).toBe('truck');
    expect(inferCarBodyType(car({ isKei: true }))).toBe('kei');
    expect(inferCarBodyType(car({ carClass: 'Race' }))).toBe('race');
    expect(inferCarBodyType(car({ isConvertible: true }))).toBe('convertible');
  });

  it('infers common shapes from model names with coupe fallback', () => {
    expect(inferCarBodyType(car({ name: "Nissan Stagea Wagon '98" }))).toBe('wagon');
    expect(inferCarBodyType(car({ name: "Toyota Land Cruiser '02" }))).toBe('suv');
    expect(inferCarBodyType(car({ name: "Honda Civic Type R (EK) '97" }))).toBe('hatch');
    expect(inferCarBodyType(car({ name: "Nissan Skyline GT-R '99" }))).toBe('coupe');
    expect(inferCarBodyType(car({ name: 'Oldtimer', year: 1965 }))).toBe('classic');
  });
});

describe('event grouping / next race', () => {
  it('groups all events and counts completions', () => {
    const done = new Set([GAME_EVENTS[0].id]);
    const groups = groupEventsByCategory(GAME_EVENTS, done);
    expect(groups.reduce((n, g) => n + g.events.length, 0)).toBe(GAME_EVENTS.length);
    expect(groups.reduce((n, g) => n + g.completed, 0)).toBe(1);
    expect(nextPendingEvent(GAME_EVENTS, done)?.id).toBe(GAME_EVENTS[1].id);
    expect(nextPendingEvent(GAME_EVENTS, new Set(GAME_EVENTS.map((e) => e.id)))).toBeNull();
  });
});

describe('onboarding state', () => {
  it('shows once until marked done', () => {
    expect(shouldShowOnboarding(null)).toBe(true);
    expect(shouldShowOnboarding('done')).toBe(false);
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    expect(readOnboardingDone(storage)).toBe(false);
    markOnboardingDone(storage);
    expect(store.get(ONBOARDING_STORAGE_KEY)).toBe('done');
    expect(readOnboardingDone(storage)).toBe(true);
  });

  it('clamps steps and survives broken storage', () => {
    expect(clampOnboardingStep(-3)).toBe(0);
    expect(clampOnboardingStep(99)).toBe(ONBOARDING_STEPS - 1);
    const broken = {
      getItem: () => {
        throw new Error('nope');
      },
      setItem: () => {
        throw new Error('nope');
      },
    };
    expect(readOnboardingDone(broken)).toBe(true);
    expect(() => markOnboardingDone(broken)).not.toThrow();
  });
});
