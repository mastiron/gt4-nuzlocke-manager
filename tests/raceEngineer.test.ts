import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import { createGarageCarFromCatalog } from '../src/domain/nuzlockeRules';
import {
  analyzeCarForEvent,
  getTireLabel,
  recommendEventsForGarage,
} from '../src/domain/raceEngineer';
import type { CatalogCar, GameEvent, GarageCar, VerificationStatus } from '../src/domain/types';

describe('Race Engineer', () => {
  const civic = CATALOG_CARS.find((c) => c.id === 'jp-honda-civic-ek9-97')!;
  const skyline = CATALOG_CARS.find((c) => c.id === 'jp-nissan-skyline-r34-02')!;
  const gsxr4 = CATALOG_CARS.find((c) => c.id === 'jp-suzuki-gsxr4-01')!;
  const eclipseV110 = CATALOG_CARS.find((c) => c.id === 'spec2-eclipse-spyder-03')!;

  const ffChallenge = GAME_EVENTS.find((e) => e.id === 'beg-ff-challenge')!;
  const frChallenge = GAME_EVENTS.find((e) => e.id === 'beg-fr-challenge')!;
  const jgtc = GAME_EVENTS.find((e) => e.id === 'jp-jgtc')!;

  it('approva una Civic FF per FF Challenge e calcola la stima A-Spec', () => {
    const car = createGarageCarFromCatalog(civic, 'starter_B');
    const result = analyzeCarForEvent({ garageCar: car, catalogCar: civic, event: ffChallenge });
    expect(result.eligible).toBe(true);
    expect(result.estimatedASpecPoints).not.toBeNull();
    expect(result.powerToWeightRatio).not.toBeNull();
  });

  it('rifiuta una Civic FF nella FR Challenge', () => {
    const car = createGarageCarFromCatalog(civic, 'starter_B');
    const result = analyzeCarForEvent({ garageCar: car, catalogCar: civic, event: frChallenge });
    expect(result.eligible).toBe(false);
    expect(result.issues.some((i) => i.code === 'DRIVETRAIN_MISMATCH')).toBe(true);
  });

  it('riconosce il fix Spec II v1.10 della Suzuki GSX-R/4 negli eventi solo Race Car', () => {
    const car = createGarageCarFromCatalog(gsxr4, 'event_prize');
    const result = analyzeCarForEvent({ garageCar: car, catalogCar: gsxr4, event: jgtc });
    expect(result.eligible).toBe(false);
    expect(result.issues.some((i) => i.code === 'SPEC2_GSXR4_FIX')).toBe(true);
  });

  it('aumenta la stima A-Spec quando si montano gomme anteriori più dure', () => {
    const softCar = createGarageCarFromCatalog(skyline, 'event_prize');
    softCar.frontTire = 'R4_RacingSoft';
    const hardCar = createGarageCarFromCatalog(skyline, 'event_prize');
    hardCar.frontTire = 'N1_Economy';

    const softAnalysis = analyzeCarForEvent({
      garageCar: softCar,
      catalogCar: skyline,
      event: GAME_EVENTS.find((e) => e.id === 'beg-4wd-challenge')!,
    });
    const hardAnalysis = analyzeCarForEvent({
      garageCar: hardCar,
      catalogCar: skyline,
      event: GAME_EVENTS.find((e) => e.id === 'beg-4wd-challenge')!,
    });

    expect(hardAnalysis.estimatedASpecPoints!).toBeGreaterThan(softAnalysis.estimatedASpecPoints!);
  });

  it('segnala dati mancanti senza inventarli sulle auto senza CV/peso', () => {
    const noSpecs = { ...eclipseV110, baseHp: null, baseWeightKg: null };
    const car = createGarageCarFromCatalog(noSpecs, 'starter_A');
    const result = analyzeCarForEvent({
      garageCar: car,
      catalogCar: noSpecs,
      event: ffChallenge,
    });
    expect(result.estimatedASpecPoints).toBeNull();
    expect(result.estimatedASpecRange).toBeNull();
    expect(result.issues.some((i) => i.code === 'MISSING_SPECS_FOR_ASPEC')).toBe(true);
  });

  it('il Consigliere Gare scarta la Sunday Cup per la Suzuki Escudo (troppo potente)', () => {
    const escudoCatalog = CATALOG_CARS.find((c) => c.id === 'jp-suzuki-escudo-98')!;
    const escudo = createGarageCarFromCatalog(escudoCatalog, 'starter_A', { id: 'escudo-1' });
    const recs = recommendEventsForGarage({
      garage: [escudo],
      catalog: CATALOG_CARS,
      events: GAME_EVENTS,
      completedEventIds: new Set(),
      targetASpecPoints: 100,
    });

    const sundayRec = recs.find((r) => r.event.id === 'beg-sunday-cup');
    expect(sundayRec).toBeDefined();
    expect(sundayRec?.bucket).toBe('overpowered');
    expect(sundayRec?.analysis.estimatedASpecPoints).toBeLessThan(20);
  });
});

describe('Race Engineer — calibrazione A-Spec (osservazioni GTPlanet)', () => {
  // Auto e schieramento identici: 300 HP, 1500 kg, gomme S2, downforce 0.
  function syntheticCar(status: VerificationStatus = 'partial'): CatalogCar {
    return {
      id: 'test-car',
      name: 'Test Car',
      manufacturer: 'Test',
      year: 2000,
      region: 'JP',
      drivetrain: 'FR',
      aspiration: 'NA',
      carClass: 'Normal',
      baseHp: 300,
      baseWeightKg: 1500,
      verificationStatus: status,
      sourceNote: 'fixture di test',
    };
  }

  function syntheticEvent(status: VerificationStatus = 'partial'): GameEvent {
    return {
      id: 'test-event',
      name: 'Test Event',
      category: 'Beginner',
      isChampionship: false,
      racesCount: 1,
      licenseRequired: 'None',
      surface: 'Tarmac',
      requiredFor100Percent: false,
      regulations: {},
      typicalOpponentHp: 300,
      typicalOpponentWeightKg: 1500,
      typicalOpponentTire: 'S2_SportsMedium',
      opponents: [],
      prizeNote: '',
      verificationStatus: status,
      sourceNote: 'fixture di test',
    };
  }

  function garageVariant(mutate: (car: GarageCar) => void): GarageCar {
    const car = createGarageCarFromCatalog(syntheticCar(), 'event_prize');
    car.frontTire = 'S2_SportsMedium';
    car.rearTire = 'S2_SportsMedium';
    car.downforceLevel = 0;
    mutate(car);
    return car;
  }

  function estimate(mutate: (car: GarageCar) => void = () => {}): number {
    const result = analyzeCarForEvent({
      garageCar: garageVariant(mutate),
      catalogCar: syntheticCar(),
      event: syntheticEvent(),
    });
    expect(result.estimatedASpecPoints).not.toBeNull();
    return result.estimatedASpecPoints!;
  }

  it('auto identica agli avversari, stesse gomme: circa 60 pt', () => {
    const pts = estimate();
    expect(pts).toBeGreaterThanOrEqual(55);
    expect(pts).toBeLessThanOrEqual(65);
  });

  it('+10% di potenza: calo di almeno 25 pt (GTPlanet: +10,4% = -34 pt)', () => {
    const base = estimate();
    const tuned = estimate((car) => {
      car.currentHp = 330;
    });
    expect(base - tuned).toBeGreaterThanOrEqual(25);
  });

  it('+100 kg su ~1500 kg: aumento di almeno 8 pt (GTPlanet: ~+13 pt)', () => {
    const base = estimate();
    const ballast = estimate((car) => {
      car.currentWeightKg = 1600;
    });
    expect(ballast - base).toBeGreaterThanOrEqual(8);
  });

  it('gomme anteriori S2 -> S1: aumento tra 8 e 14 pt (GTPlanet: ~+11 pt)', () => {
    const base = estimate();
    const harder = estimate((car) => {
      car.frontTire = 'S1_SportsHard';
    });
    expect(harder - base).toBeGreaterThanOrEqual(8);
    expect(harder - base).toBeLessThanOrEqual(14);
  });

  it('downforce 0 -> 60: calo di almeno 20 pt (GTPlanet: wing 30->60 ~ -25 pt)', () => {
    const base = estimate();
    const winged = estimate((car) => {
      car.downforceLevel = 60;
    });
    expect(base - winged).toBeGreaterThanOrEqual(20);
  });

  it('espone un intervallo coerente, ampiezza da confidence, clamp 1..200', () => {
    // partial/partial -> medium, ±20 attorno a 60
    const medium = analyzeCarForEvent({
      garageCar: garageVariant(() => {}),
      catalogCar: syntheticCar('partial'),
      event: syntheticEvent('partial'),
    });
    expect(medium.confidence).toBe('medium');
    expect(medium.estimatedASpecRange).toEqual({ min: 40, max: 80 });

    // un lato unverified -> low, ±30
    const low = analyzeCarForEvent({
      garageCar: garageVariant(() => {}),
      catalogCar: syntheticCar('partial'),
      event: syntheticEvent('unverified'),
    });
    expect(low.confidence).toBe('low');
    expect(low.estimatedASpecRange).toEqual({ min: 30, max: 90 });

    // high solo se entrambi verified (nel dataset attuale: mai)
    const high = analyzeCarForEvent({
      garageCar: garageVariant(() => {}),
      catalogCar: syntheticCar('verified'),
      event: syntheticEvent('verified'),
    });
    expect(high.confidence).toBe('high');
    expect(high.estimatedASpecRange).toEqual({ min: 50, max: 70 });

    // clamp al pavimento: stima 1, intervallo non scende sotto 1
    const floored = analyzeCarForEvent({
      garageCar: garageVariant((car) => {
        car.currentHp = 1500;
      }),
      catalogCar: syntheticCar(),
      event: syntheticEvent(),
    });
    expect(floored.estimatedASpecPoints).toBe(1);
    expect(floored.estimatedASpecRange!.min).toBe(1);
    expect(floored.estimatedASpecRange!.max).toBeLessThanOrEqual(200);
    expect(floored.estimatedASpecRange!.min).toBeLessThanOrEqual(floored.estimatedASpecPoints!);
    expect(floored.estimatedASpecRange!.max).toBeGreaterThanOrEqual(floored.estimatedASpecPoints!);
  });

  it('messaggi EN di default e IT con locale: "it"', () => {
    const civic = CATALOG_CARS.find((c) => c.id === 'jp-honda-civic-ek9-97')!;
    const frChallenge = GAME_EVENTS.find((e) => e.id === 'beg-fr-challenge')!;
    const car = createGarageCarFromCatalog(civic, 'starter_B');

    const en = analyzeCarForEvent({ garageCar: car, catalogCar: civic, event: frChallenge });
    expect(en.issues.find((i) => i.code === 'DRIVETRAIN_MISMATCH')?.message).toContain(
      'Drivetrain not allowed',
    );

    const it = analyzeCarForEvent({
      garageCar: car,
      catalogCar: civic,
      event: frChallenge,
      locale: 'it',
    });
    expect(it.issues.find((i) => i.code === 'DRIVETRAIN_MISMATCH')?.message).toContain(
      'Trazione non ammessa',
    );

    // raccomandazione sotto soglia (60 < 100) nelle due lingue
    const enRec = analyzeCarForEvent({
      garageCar: garageVariant(() => {}),
      catalogCar: syntheticCar(),
      event: syntheticEvent(),
    });
    expect(enRec.recommendations.join(' ')).toContain('below the 100 pts target');
    const itRec = analyzeCarForEvent({
      garageCar: garageVariant(() => {}),
      catalogCar: syntheticCar(),
      event: syntheticEvent(),
      locale: 'it',
    });
    expect(itRec.recommendations.join(' ')).toContain("sotto l'obiettivo 100 pt");
  });

  it('getTireLabel localizza Dirt/Snow, default EN', () => {
    expect(getTireLabel('Dirt')).toBe('Dirt');
    expect(getTireLabel('Snow')).toBe('Snow');
    expect(getTireLabel('Dirt', 'it')).toBe('Dirt (sterrato)');
    expect(getTireLabel('Snow', 'it')).toBe('Snow (neve)');
    expect(getTireLabel('S1_SportsHard', 'it')).toBe('S1 Sports Hard');
  });
});
