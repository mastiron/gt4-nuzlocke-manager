import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import { STARTER_LICENSES } from '../src/data/licenses';

describe('Integrità dataset GT4 Spec II v1.10', () => {
  it('contiene ID univoci per tutte le auto del catalogo', () => {
    const ids = CATALOG_CARS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('include le 4 nuove auto ufficialmente aggiunte in Spec II v1.10', () => {
    const newV110 = CATALOG_CARS.filter((c) => c.isSpecIINewV110);
    expect(newV110.length).toBeGreaterThanOrEqual(4);
    expect(newV110.some((c) => c.name.includes('ECLIPSE Spyder GTS'))).toBe(true);
    expect(newV110.some((c) => c.name.includes('CELICA GT-R (ST183'))).toBe(true);
  });

  it('include Suzuki ESCUDO Dirt Trial Car \'98 con specifiche GT4 verificate', () => {
    const escudo = CATALOG_CARS.find((c) => c.id === 'jp-suzuki-escudo-98');
    expect(escudo).toBeDefined();
    expect(escudo?.baseHp).toBe(987);
    expect(escudo?.baseWeightKg).toBe(800);
    expect(escudo?.drivetrain).toBe('4WD');
    expect(escudo?.verificationStatus).toBe('verified');
  });

  it('copre il parco auto GT4 completo (700+ auto, case principali piene)', () => {
    expect(CATALOG_CARS.length).toBeGreaterThanOrEqual(720);
    const byMake = new Map<string, number>();
    for (const c of CATALOG_CARS) byMake.set(c.manufacturer, (byMake.get(c.manufacturer) ?? 0) + 1);
    expect(byMake.size).toBeGreaterThanOrEqual(75);
    expect(byMake.get('Toyota')).toBeGreaterThanOrEqual(65);
    expect(byMake.get('Nissan')).toBeGreaterThanOrEqual(100);
    expect(byMake.get('Honda')).toBeGreaterThanOrEqual(75);
    expect(byMake.get('Mazda')).toBeGreaterThanOrEqual(48);
    expect(byMake.get('Mitsubishi')).toBeGreaterThanOrEqual(50);
    expect(byMake.get('Subaru')).toBeGreaterThanOrEqual(28);
    expect(byMake.get('Suzuki')).toBeGreaterThanOrEqual(11);
    expect(byMake.get('Daihatsu')).toBeGreaterThanOrEqual(12);
  });

  it('nessun duplicato nome+casa+anno', () => {
    const keys = CATALOG_CARS.map((c) => `${c.manufacturer}|${c.name}|${c.year}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('specifiche tecniche GT4 per quasi tutto il catalogo, valori plausibili', () => {
    const withSpecs = CATALOG_CARS.filter((c) => c.baseHp !== null && c.baseWeightKg !== null);
    expect(withSpecs.length).toBeGreaterThanOrEqual(720);
    expect(withSpecs.length / CATALOG_CARS.length).toBeGreaterThan(0.95);
    for (const c of withSpecs) {
      expect(c.baseHp!).toBeGreaterThanOrEqual(1);
      expect(c.baseHp!).toBeLessThanOrEqual(1100);
      expect(c.baseWeightKg!).toBeGreaterThanOrEqual(250);
      expect(c.baseWeightKg!).toBeLessThanOrEqual(3600);
    }
    const city = CATALOG_CARS.find((c) => c.name.includes('City Turbo'));
    expect(city?.baseHp).toBe(99);
    expect(city?.baseWeightKg).toBe(734);
    const civic = CATALOG_CARS.find((c) => c.name.includes('Civic 1500 25i'));
    expect(civic?.baseHp).toBe(90);
    expect(civic?.baseWeightKg).toBe(813);
  });

  it('contiene ID univoci e verificationStatus valido per tutti gli eventi', () => {
    const ids = GAME_EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const ev of GAME_EVENTS) {
      expect(['verified', 'partial', 'unverified']).toContain(ev.verificationStatus);
    }
  });

  it('contiene esattamente le 4 patenti starter B, A, IB, IA con premio bronzo', () => {
    expect(STARTER_LICENSES.map((l) => l.id)).toEqual(['B', 'A', 'IB', 'IA']);
    for (const lic of STARTER_LICENSES) {
      expect(lic.starterMedal).toBe('bronze');
    }
  });
});
