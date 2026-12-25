import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import { createGarageCarFromCatalog } from '../src/domain/nuzlockeRules';
import { analyzeCarForEvent, recommendEventsForGarage } from '../src/domain/raceEngineer';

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

  it('segnala dati mancanti senza inventarli sulle nuove auto v1.10 senza CV/peso verificati', () => {
    const car = createGarageCarFromCatalog(eclipseV110, 'starter_A');
    const result = analyzeCarForEvent({
      garageCar: car,
      catalogCar: eclipseV110,
      event: ffChallenge,
    });
    expect(result.estimatedASpecPoints).toBeNull();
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
