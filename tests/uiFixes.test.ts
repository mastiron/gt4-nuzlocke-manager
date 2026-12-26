import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { brandLuminance, logoNeedsLightPlate, CarVisual } from '../src/components/ManufacturerLogo';
import { LicenseBadge } from '../src/components/StarterLicensesPanel';
import type { CatalogCar } from '../src/domain/types';

describe('dark manufacturer logos get a light plate', () => {
  it('flags dark brand colors from the real-device screenshots', () => {
    expect(logoNeedsLightPlate('Ford')).toBe(true);
    expect(logoNeedsLightPlate('Volkswagen')).toBe(true);
    expect(logoNeedsLightPlate('Peugeot')).toBe(true);
    expect(logoNeedsLightPlate('Acura')).toBe(true);
  });

  it('leaves bright brand colors unplated', () => {
    expect(logoNeedsLightPlate('Honda')).toBe(false);
    expect(logoNeedsLightPlate('Suzuki')).toBe(false);
    expect(logoNeedsLightPlate('Renault')).toBe(false);
  });

  it('luminance is ordered black < blue < yellow < white', () => {
    expect(brandLuminance('#000000')).toBe(0);
    expect(brandLuminance('#00274d')).toBeLessThan(brandLuminance('#ffcc33'));
    expect(brandLuminance('#ffffff')).toBeCloseTo(1, 5);
  });
});

describe('compact slot visual', () => {
  const car: CatalogCar = {
    id: 'mb-test',
    name: 'Test',
    manufacturer: 'Mercedes-Benz',
    year: 2004,
    region: 'EU',
    drivetrain: 'FR',
    aspiration: 'NA',
    carClass: 'Normal',
    baseHp: null,
    baseWeightKg: null,
    verificationStatus: 'partial',
    sourceNote: 'test',
  };

  it('stacks make and year instead of a horizontal banner', () => {
    const html = renderToString(createElement(CarVisual, { car, compact: true }));
    expect(html).toContain('car-visual-compact');
    expect(html).toContain('Mercedes-Benz');
    expect(html).toContain('2004');
  });
});

describe('license badges', () => {
  it('renders shield, letter and medal bar per level', () => {
    const b = renderToString(createElement(LicenseBadge, { shortLabel: 'B', medal: 'bronze' }));
    expect(b).toContain('level-b');
    expect(b).toContain('medal-bronze');
    expect(b).toContain('>B<');
    const ia = renderToString(createElement(LicenseBadge, { shortLabel: 'IA', medal: 'gold' }));
    expect(ia).toContain('level-ia');
    expect(ia).toContain('medal-gold');
    expect(ia).toContain('>IA<');
    const none = renderToString(createElement(LicenseBadge, { shortLabel: 'IB' }));
    expect(none).toContain('medal-none');
  });
});
