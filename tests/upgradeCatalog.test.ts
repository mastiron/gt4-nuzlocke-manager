import { describe, expect, it } from 'vitest';
import { PART_CATALOG, partStatus, recommendNextUpgrades } from '../src/domain/upgradeCatalog';
import { APP_VERSION } from '../src/version';
import type { CatalogCar, GarageCar } from '../src/domain/types';

const baseCat: CatalogCar = {
  id: 'x', name: 'Test', manufacturer: 'Test', year: 2003, region: 'EU',
  drivetrain: 'FF', aspiration: 'NA', carClass: 'Normal',
  baseHp: 118, baseWeightKg: 958, verificationStatus: 'partial', sourceNote: 'test',
};
const car: GarageCar = {
  id: 'g1', catalogCarId: 'x', source: 'starter_B', status: 'alive',
  acquiredAt: '2026-12-26T00:00:00Z', currentHp: 118, currentWeightKg: 958,
  frontTire: 'N3_Street', rearTire: 'N3_Street', downforceLevel: 0,
  upgrades: {
    engineStage: 0, turboOrSupercharger: false, ecuChip: false, exhaust: 'stock',
    weightReductionStage: 0, wingDownforce: false, nitrous: false,
    awdSwapSpecII: false, customTransmission: false, suspension: false,
  },
};

describe('upgrade catalog', () => {
  it('has GT4 stages: turbo 1-5, engine/weight 1-3', () => {
    expect(PART_CATALOG.find((p) => p.id === 'turbo')?.options).toEqual(['0','1','2','3','4','5']);
    expect(PART_CATALOG.find((p) => p.id === 'engine')?.options).toEqual(['0','1','2','3']);
    expect(PART_CATALOG.find((p) => p.id === 'weight')?.options).toEqual(['0','1','2','3']);
  });
  it('eligibility by aspiration and class', () => {
    const turboCar = { ...baseCat, aspiration: 'Turbo' as const };
    expect(partStatus('engine', turboCar, car)).toBe('unavailable');
    expect(partStatus('turbo', turboCar, car)).toBe('available');
    expect(partStatus('intercooler', baseCat, car)).toBe('unavailable');
    const raceCar = { ...baseCat, carClass: 'Race' as const, aspiration: 'NA' as const };
    expect(partStatus('suspension', raceCar, car)).toBe('factory');
    expect(partStatus('exhaust', raceCar, car)).toBe('factory');
    expect(partStatus('vcd', baseCat, car)).toBe('unavailable');
    expect(partStatus('awdSwap', baseCat, car)).toBe('unavailable');
  });
  it('recommends next upgrades in order, skipping installed/factory', () => {
    const recs = recommendNextUpgrades(car, baseCat, 5);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].partId).toBe('weight');
    expect(recs[0].nextValue).toBe('1');
    const raceCar = { ...baseCat, carClass: 'Race' as const };
    const raceRecs = recommendNextUpgrades(car, raceCar, 10);
    expect(raceRecs.some((r) => r.partId === 'suspension')).toBe(false);
  });
  it('semantic version is progressive', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
