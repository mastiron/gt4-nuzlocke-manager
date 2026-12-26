import { describe, expect, it } from 'vitest';
import { TRACKS, EVENT_RACES, racesForEvent, firstTrackForEvent, trackPath } from '../src/data/tracks';
import { hasManufacturerLogo } from '../src/components/ManufacturerLogo';

describe('real track outlines', () => {
  it('every track outline is distinct', () => {
    const shapes = Object.values(TRACKS).map((t) => t.points);
    expect(new Set(shapes).size).toBe(shapes.length);
    expect(shapes.length).toBeGreaterThanOrEqual(40);
  });
  it('FF Challenge lists its five real races', () => {
    const races = racesForEvent('beg-ff-challenge', 5);
    expect(races.map((r) => TRACKS[r.trackId].name)).toEqual([
      'Mid-Field Raceway', 'Suzuka Circuit East', 'Hong Kong', 'Grand Valley East', 'Twin Ring Motegi East',
    ]);
    expect(races.map((r) => r.laps)).toEqual([2, 3, 2, 2, 2]);
  });
  it('Rally dUmbria is Citta di Aria tarmac outline', () => {
    expect(firstTrackForEvent('sc-umbria-easy')?.name).toBe('Città di Aria');
  });
  it('unknown events fall back to honest slots', () => {
    const races = racesForEvent('nope', 3);
    expect(races).toHaveLength(3);
    expect(races.every((r) => r.unknown)).toBe(true);
  });
  it('all referenced tracks exist', () => {
    for (const races of Object.values(EVENT_RACES)) for (const r of races) expect(TRACKS[r.trackId]).toBeTruthy();
  });
  it('outlines are detailed smooth paths, not crude polygons', () => {
    for (const t of Object.values(TRACKS)) {
      expect(t.points.trim().split(/\s+/).length).toBeGreaterThanOrEqual(14);
      const d = trackPath(t.points);
      expect(d.startsWith('M ')).toBe(true);
      expect(d).toContain(' C ');
      expect(d.endsWith(' Z')).toBe(true);
    }
  });
  it('McLaren logo available, Alfa Romeo badge fallback', () => {
    expect(hasManufacturerLogo('McLaren')).toBe(true);
    expect(hasManufacturerLogo('Alfa Romeo')).toBe(false);
  });
});
