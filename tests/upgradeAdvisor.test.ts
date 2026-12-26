import { describe, expect, it } from 'vitest';
import { adviseUpgrades, setupAdvice } from '../src/domain/upgradeAdvisor';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import type { GarageCar } from '../src/domain/types';

function garageCar(catalogCarId: string, partial: Partial<GarageCar> = {}): GarageCar {
  return {
    id: 'g1',
    catalogCarId,
    nickname: 'fabiuz',
    source: 'starter_B',
    status: 'alive',
    acquiredAt: '2026-12-26T00:00:00.000Z',
    currentHp: null,
    currentWeightKg: null,
    frontTire: 'N3_Street',
    rearTire: 'N3_Street',
    downforceLevel: 0,
    upgrades: {
      engineStage: 0,
      turboOrSupercharger: false,
      ecuChip: false,
      exhaust: 'stock',
      weightReductionStage: 0,
      wingDownforce: false,
      nitrous: false,
      awdSwapSpecII: false,
      customTransmission: false,
      suspension: false,
    },
    ...partial,
  };
}

describe('upgrade advisor: fabiuz at Rally d’Umbria', () => {
  const peugeot = CATALOG_CARS.find(
    (c) => c.manufacturer === 'Peugeot' && c.name.includes('106 S16'),
  )!;
  const umbria = GAME_EVENTS.find((e) => e.id === 'sc-umbria-easy')!;

  it('dataset surface is tarmac (Citta di Aria), not dirt', () => {
    expect(umbria.surface).toBe('Tarmac');
    expect(peugeot.baseHp).toBe(118);
    expect(peugeot.baseWeightKg).toBe(958);
  });

  it('flags stock fabiuz not competitive and plans road tires/weight/power, no rally tires', () => {
    const advice = adviseUpgrades({
      garageCar: garageCar(peugeot.id),
      catalogCar: peugeot,
      event: umbria,
      targetASpecPoints: 100,
    });
    expect(advice.verdict).toBe('not-competitive');
    expect(advice.needsSurfaceTires).toBe(false);
    expect(advice.playerKgPerHp).toBeCloseTo(8.12, 1);
    expect(advice.opponentKgPerHp).toBe(7);
    const codes = advice.steps.map((s) => s.code);
    expect(codes).not.toContain('surfaceTires');
    expect(codes[0]).toBe('tires');
    expect(codes).toContain('weight1');
    expect(codes.some((c) => ['ecuExhaust', 'engine1', 'turbo'].includes(c))).toBe(true);
    // Projected pace improves step by step.
    const last = advice.steps[advice.steps.length - 1];
    expect(last.projectedWeightKg / last.projectedHp).toBeLessThan(8.12);
  });

  it('warns when upgrades push projected points below target', () => {
    const advice = adviseUpgrades({
      garageCar: garageCar(peugeot.id),
      catalogCar: peugeot,
      event: umbria,
      targetASpecPoints: 100,
    });
    // Full plan incl. turbo must cross below 100 at some step, or stop
    // before crossing because pace matched; either way flag is coherent.
    for (const [i, step] of advice.steps.entries()) {
      if (step.projectedASpec !== null && step.projectedASpec < 100) {
        expect(advice.belowTargetFromStep).toBe(i);
        expect(step.dropsBelowTarget).toBe(true);
        break;
      }
    }
    // With a very high target, even the first step warns.
    const strict = adviseUpgrades({
      garageCar: garageCar(peugeot.id),
      catalogCar: peugeot,
      event: umbria,
      targetASpecPoints: 190,
    });
    expect(strict.belowTargetFromStep).toBe(0);
  });

  it('dirt events do require surface tires', () => {
    const dirt = GAME_EVENTS.find((e) => e.surface === 'Dirt');
    if (!dirt) return;
    const advice = adviseUpgrades({
      garageCar: garageCar(peugeot.id),
      catalogCar: peugeot,
      event: dirt,
      targetASpecPoints: 100,
    });
    expect(advice.needsSurfaceTires).toBe(true);
    expect(advice.steps[0].code).toBe('surfaceTires');
  });

  it('setup differs FF tarmac vs rally', () => {
    const ff = setupAdvice('FF', 'Tarmac', 958);
    const rally = setupAdvice('FF', 'Dirt', 958);
    expect(ff.find((r) => r.code === 'camber')?.value).toContain('2.5');
    expect(rally.find((r) => r.code === 'tires')?.value).toBe('Dirt');
    expect(rally.find((r) => r.code === 'rideHeight')?.value).toContain('high');
  });
});
