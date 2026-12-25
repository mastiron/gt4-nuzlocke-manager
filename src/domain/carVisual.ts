import type { CatalogCar, EventCategory, GameEvent } from './types';

/**
 * Visual helpers for the catalog UX.
 *
 * No manufacturer logos and no photos: tiles use generated initials and a
 * deterministic colour, cars use generic body silhouettes. Body type is
 * inferred transparently from dataset flags first (truck/kei/convertible/
 * race class), then from well-known model-name keywords; anything else
 * falls back to a generic coupe/sedan shape. This is purely cosmetic and
 * never feeds specs or rules.
 */

export type CarBodyType =
  | 'hatch'
  | 'sedan'
  | 'coupe'
  | 'wagon'
  | 'suv'
  | 'kei'
  | 'convertible'
  | 'race'
  | 'truck'
  | 'classic';

const HATCH_KEYWORDS = [
  'civic type r (ek)', 'civic type r (ep)', 'golf', 'polo', 'clio', '206', '207',
  'swift', 'fit', 'jazz', 'yaris', 'vitz', 'march', 'micra', 'fiesta', 'focus rs',
  'mini', 'lupo', 'a2', 'punto', 'uno', 'starlet', 'glanza', 'pulsar', 'alto',
  'wagon r', 'move', 'mira', 'copen', 'beat', 'az-1', 'cappuccino',
];
const WAGON_KEYWORDS = ['wagon', 'avant', 'touring', 'estate', 'variant', 'legacy touring', 'stagea', 'caldina', 'airtrek'];
const SUV_KEYWORDS = [
  'land cruiser', 'pajero', 'rav4', 'cr-v', 'x5', 'x3', 'ml ', 'g-class', 'range rover',
  'forester', 'outlander', 'touareg', 'cayenne', 'fx45', 'murano', 'tribute', 'escape',
  'grand vitara', 'jimny', 'samurai', 'defender', 'wrangler', 'cherokee', 'durango',
  'expedition', 'escalade', 'navigator', '4runner', 'hilux surf', 'terrano', 'patrol',
];
const SEDAN_KEYWORDS = [
  'accord', 'camry', 'galant', 'lancer', 'impreza sedan', 'legacy b4', 'skyline sedan',
  'chaser', 'mark ii', 'cresta', 'aristo', 'celsior', 'crown', 'cedric', 'gloria',
  'laurel', 'cefiro', 'primera', 'bluebird', 'passat', 'a4', 'a6', 'a8', '3 series',
  '5 series', '7 series', 'c-class', 'e-class', 's-class', 'omega', 'vectra', 'mondeo',
  'taurus', 'impala', '300c', 'charger', 'seville', 'deville', 'ls 400', 'gs300', 'is200',
  'is300', 'altezza', 'verossa', 'progrès', 'progres', 'brevis', 'soarer',
];
const CLASSIC_YEAR_MAX = 1979;

export function inferCarBodyType(car: CatalogCar): CarBodyType {
  if (car.isTruck) return 'truck';
  if (car.isKei) return 'kei';
  if (car.carClass === 'Race') return 'race';
  if (car.isConvertible) return 'convertible';
  const name = car.name.toLowerCase();
  if (/\b(pickup|truck|f-150|silverado|ram 1500|tacoma|tundra|lightning)\b/.test(name)) return 'truck';
  if (WAGON_KEYWORDS.some((k) => name.includes(k))) return 'wagon';
  if (SUV_KEYWORDS.some((k) => name.includes(k))) return 'suv';
  if (HATCH_KEYWORDS.some((k) => name.includes(k))) return 'hatch';
  if (car.year <= CLASSIC_YEAR_MAX || car.carClass === 'Classic') return 'classic';
  if (SEDAN_KEYWORDS.some((k) => name.includes(k))) return 'sedan';
  return 'coupe';
}

export interface ManufacturerGroup {
  manufacturer: string;
  cars: CatalogCar[];
  initials: string;
  hue: number;
}

/** Deterministic hue (0-359) from the manufacturer name: stable tile colours. */
export function manufacturerHue(manufacturer: string): number {
  let hash = 0;
  for (let i = 0; i < manufacturer.length; i += 1) {
    hash = (hash * 31 + manufacturer.charCodeAt(i)) >>> 0;
  }
  return hash % 360;
}

export function manufacturerInitials(manufacturer: string): string {
  const words = manufacturer.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function groupCarsByManufacturer(cars: CatalogCar[]): ManufacturerGroup[] {
  const byName = new Map<string, CatalogCar[]>();
  for (const car of cars) {
    const list = byName.get(car.manufacturer) ?? [];
    list.push(car);
    byName.set(car.manufacturer, list);
  }
  return [...byName.entries()]
    .map(([manufacturer, list]) => ({
      manufacturer,
      cars: [...list].sort((a, b) => a.name.localeCompare(b.name)),
      initials: manufacturerInitials(manufacturer),
      hue: manufacturerHue(manufacturer),
    }))
    .sort((a, b) => b.cars.length - a.cars.length || a.manufacturer.localeCompare(b.manufacturer));
}

export interface EventCategoryGroup {
  category: EventCategory;
  events: GameEvent[];
  completed: number;
}

export function groupEventsByCategory(
  events: GameEvent[],
  completedIds: ReadonlySet<string>,
): EventCategoryGroup[] {
  const byCategory = new Map<EventCategory, GameEvent[]>();
  for (const ev of events) {
    const list = byCategory.get(ev.category) ?? [];
    list.push(ev);
    byCategory.set(ev.category, list);
  }
  return [...byCategory.entries()].map(([category, list]) => ({
    category,
    events: list,
    completed: list.filter((e) => completedIds.has(e.id)).length,
  }));
}

/** First not-yet-completed event in dataset order: the "next race" spotlight. */
export function nextPendingEvent(
  events: GameEvent[],
  completedIds: ReadonlySet<string>,
): GameEvent | null {
  return events.find((e) => !completedIds.has(e.id)) ?? null;
}
