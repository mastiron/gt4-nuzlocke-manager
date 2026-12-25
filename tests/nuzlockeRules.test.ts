import { describe, expect, it } from 'vitest';
import { CATALOG_CARS } from '../src/data/cars';
import { GAME_EVENTS } from '../src/data/events';
import {
  applyRaceResult,
  canAcquireFromSource,
  canAddAliveCar,
  canClaimEventPrize,
  createGarageCarFromCatalog,
  createInitialStarterLicenses,
  DEFAULT_NUZLOCKE_RULES,
  isStarterSetupComplete,
} from '../src/domain/nuzlockeRules';

describe('Regole Nuzlocke e Garage', () => {
  const civic = CATALOG_CARS.find((c) => c.id === 'jp-honda-civic-ek9-97')!;
  const sundayCup = GAME_EVENTS.find((e) => e.id === 'beg-sunday-cup')!;

  it('impedisce di aggiungere più di 6 auto vive', () => {
    const garage = Array.from({ length: 6 }, (_, i) =>
      createGarageCarFromCatalog(civic, 'event_prize', { id: `car-${i}` }),
    );
    expect(canAddAliveCar(garage, DEFAULT_NUZLOCKE_RULES).allowed).toBe(false);

    // Se una muore, torna disponibile uno slot
    garage[0].status = 'dead';
    expect(canAddAliveCar(garage, DEFAULT_NUZLOCKE_RULES).allowed).toBe(true);
  });

  it('blocca acquisti liberi dal concessionario quando non consentiti', () => {
    expect(canAcquireFromSource('dealership', DEFAULT_NUZLOCKE_RULES).allowed).toBe(false);
    expect(
      canAcquireFromSource('dealership', { ...DEFAULT_NUZLOCKE_RULES, allowFreeDealership: true }).allowed,
    ).toBe(true);
  });

  it('richiede tutte le 4 patenti starter per completare lo setup iniziale', () => {
    const licenses = createInitialStarterLicenses();
    expect(isStarterSetupComplete(licenses, DEFAULT_NUZLOCKE_RULES)).toBe(false);
    for (const l of licenses) {
      l.medal = 'bronze';
    }
    expect(isStarterSetupComplete(licenses, DEFAULT_NUZLOCKE_RULES)).toBe(true);
  });

  it('elimina automaticamente l’auto in caso di sconfitta e aggiorna log e progressi', () => {
    const car = createGarageCarFromCatalog(civic, 'starter_B', { id: 'starter-1' });
    const res = applyRaceResult({
      garage: [car],
      eventProgress: [],
      raceLogs: [],
      event: sundayCup,
      garageCarId: car.id,
      catalogCarName: civic.name,
      position: 2,
      aspecPoints: 112,
      rules: DEFAULT_NUZLOCKE_RULES,
    });

    expect(res.eliminatedCar).toBe(true);
    expect(res.garage[0].status).toBe('dead');
    expect(res.raceLogs.length).toBe(1);
    expect(res.raceLogs[0].outcome).toBe('loss');
    expect(res.eventProgress[0].completed).toBe(false);
    expect(res.eventProgress[0].attempts).toBe(1);
  });

  it('impedisce doppio riscatto del premio Randomizer per lo stesso evento', () => {
    const res = canClaimEventPrize(
      'beg-sunday-cup',
      [{ eventId: 'beg-sunday-cup', completed: true, attempts: 1, prizeClaimedCarId: 'car-1' }],
      DEFAULT_NUZLOCKE_RULES,
    );
    expect(res.allowed).toBe(false);
  });
});
