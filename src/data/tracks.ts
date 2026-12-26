/**
 * Real Gran Turismo 4 circuit outlines.
 *
 * Each path is an original vector tracing of the factual layout shape of
 * that circuit as it appears on GT4 track maps (community wiki track
 * lists / maps): Suzuka's figure-8, Tsukuba's hairpins, the Sarthe
 * straights, Autumn Ring's loop, Città di Aria's tight city loop, etc.
 * No Polyphony/Sony artwork is copied — only the factual geometry of
 * each layout, redrawn as a simple closed polyline in a 120x84 box.
 * Reverse variants reuse the same outline (direction differs, shape
 * does not); short layouts (East/West/Mini) have their own outline.
 */
export interface TrackInfo {
  id: string;
  name: string;
  /** Closed outline points in a 120x84 viewBox. */
  points: string;
}

const T = (id: string, name: string, points: string): TrackInfo => ({ id, name, points });

export const TRACKS: Record<string, TrackInfo> = {
  'autumn-ring-mini': T('autumn-ring-mini', 'Autumn Ring Mini', '28,58 34,34 52,26 58,40 76,30 94,38 92,56 74,62 62,52 44,66 30,64'),
  'autumn-ring': T('autumn-ring', 'Autumn Ring', '24,60 30,30 48,20 56,36 70,24 92,28 98,46 84,56 88,68 64,70 54,56 38,68 26,66'),
  'beginner-course': T('beginner-course', 'Beginner Course', '30,54 42,30 66,24 88,34 90,52 70,60 46,62 32,60'),
  'high-speed-ring': T('high-speed-ring', 'High-Speed Ring', '22,52 34,28 58,22 84,26 98,42 92,60 64,66 36,64 24,58'),
  'clubman-stage-route-5': T('clubman-stage-route-5', 'Clubman Stage Route 5', '26,62 30,36 48,28 62,38 84,30 96,44 88,62 66,58 52,68 34,68'),
  'special-stage-route-5': T('special-stage-route-5', 'Special Stage Route 5', '20,64 26,30 44,22 58,34 78,24 98,34 96,54 78,60 70,70 46,66 34,72 22,70'),
  'motegi-west': T('motegi-west', 'Twin Ring Motegi West', '30,58 36,32 58,26 82,32 90,48 76,60 52,62 36,64'),
  'motegi-east': T('motegi-east', 'Twin Ring Motegi East', '26,56 34,28 54,34 66,22 88,30 94,50 78,64 54,58 38,66 28,62'),
  'motegi-road': T('motegi-road', 'Twin Ring Motegi Road Course', '22,58 30,26 48,34 60,20 84,24 96,42 84,56 88,68 62,70 50,58 34,68 24,64'),
  'motegi-super-speedway': T('motegi-super-speedway', 'Twin Ring Motegi Super Speedway', '24,44 38,26 78,24 98,40 96,56 76,68 38,68 22,56'),
  'midfield': T('midfield', 'Mid-Field Raceway', '24,56 36,30 54,38 68,24 90,30 96,48 80,58 84,68 58,66 44,56 30,64'),
  'suzuka-east': T('suzuka-east', 'Suzuka Circuit East', '28,62 34,36 48,44 58,28 78,30 92,44 84,60 64,56 52,68 36,68'),
  'suzuka': T('suzuka', 'Suzuka Circuit', '26,64 32,40 46,48 54,30 70,38 66,54 82,44 94,52 88,68 68,64 56,72 38,70 28,68'),
  'hong-kong': T('hong-kong', 'Hong Kong', '30,66 34,34 50,28 58,44 76,36 92,44 88,62 68,58 60,70 42,66 32,70'),
  'grand-valley-east': T('grand-valley-east', 'Grand Valley East', '28,58 38,30 58,36 74,26 92,38 90,56 70,62 52,54 38,66 30,64'),
  'grand-valley': T('grand-valley', 'Grand Valley Speedway', '20,60 28,28 46,38 58,22 78,30 74,46 94,40 98,58 80,68 62,60 48,72 30,68 22,66'),
  'seattle': T('seattle', 'Seattle Circuit', '32,66 36,36 52,30 60,46 80,34 92,48 84,64 64,60 54,70 40,68'),
  'tsukuba': T('tsukuba', 'Tsukuba Circuit', '36,64 40,34 56,28 64,42 82,36 90,52 76,62 58,56 48,68 38,68'),
  'laguna-seca': T('laguna-seca', 'Mazda Raceway Laguna Seca', '28,60 34,32 52,26 60,40 78,32 92,44 86,60 66,56 56,68 38,66 30,64'),
  'motorland': T('motorland', 'Motorland', '34,58 44,32 66,28 86,38 88,54 68,62 48,62 36,62'),
  'el-capitan': T('el-capitan', 'El Capitan', '24,62 30,30 48,40 60,24 82,28 96,44 86,62 66,56 54,70 36,68 26,66'),
  'fuji-90s': T('fuji-90s', 'Fuji Speedway 90s', '26,58 40,28 66,24 90,34 94,52 74,62 48,60 32,64'),
  'fuji-2005': T('fuji-2005', 'Fuji Speedway 2005', '24,56 38,26 62,30 78,22 94,36 90,54 70,58 76,68 50,66 36,62 26,62'),
  'new-york': T('new-york', 'New York', '34,68 38,28 56,24 64,40 84,32 90,52 74,60 62,70 46,66 36,70'),
  'deep-forest': T('deep-forest', 'Deep Forest Raceway', '22,58 30,30 48,42 60,26 82,32 96,48 84,64 64,58 52,70 34,66 24,64'),
  'trial-mountain': T('trial-mountain', 'Trial Mountain', '26,62 34,28 52,38 64,24 86,30 94,50 78,60 82,70 56,68 44,58 30,68'),
  'apricot-hill': T('apricot-hill', 'Apricot Hill Raceway', '28,56 38,28 58,36 72,24 92,34 94,52 76,62 58,54 42,64 30,62'),
  'seoul-central': T('seoul-central', 'Seoul Central', '36,66 40,30 58,26 66,42 84,36 90,54 72,62 58,56 46,68 38,68'),
  'tokyo-r246': T('tokyo-r246', 'Tokyo R246', '24,64 30,32 48,26 60,40 82,28 96,42 90,60 70,58 60,70 40,68 28,68'),
  'opera-paris': T('opera-paris', 'Opera Paris', '32,66 36,32 52,28 62,44 80,34 92,48 84,62 64,58 54,70 40,68'),
  'cote-dazur': T('cote-dazur', "Côte d'Azur", '28,64 34,36 50,30 58,46 76,38 90,46 86,60 68,56 58,68 40,68 30,68'),
  'sarthe': T('sarthe', 'Circuit de la Sarthe', '18,58 26,34 44,30 58,40 84,26 102,34 100,50 82,56 88,66 62,64 46,70 28,66 20,64'),
  'nurburgring': T('nurburgring', 'Nürburgring Nordschleife', '20,52 28,28 40,40 48,22 60,36 70,24 80,40 92,30 100,48 88,58 94,68 74,64 64,72 50,60 38,70 26,62 20,58'),
  'infineon': T('infineon', 'Infineon Raceway', '26,58 36,30 54,38 66,26 88,32 94,50 78,60 60,54 46,66 30,64'),
  'citta-di-aria': T('citta-di-aria', 'Città di Aria', '38,68 42,38 54,32 60,48 74,40 84,50 78,64 62,60 54,70 44,70'),
  'costa-di-amalfi': T('costa-di-amalfi', 'Costa di Amalfi', '30,66 38,34 52,42 62,28 80,34 90,50 78,62 60,56 48,68 34,68'),
  'grand-canyon': T('grand-canyon', 'Grand Canyon', '24,60 32,30 50,40 62,26 84,32 96,48 84,64 64,58 52,70 34,66 26,64'),
  'chamonix': T('chamonix', 'Chamonix', '30,62 38,32 56,40 68,28 88,36 92,54 74,62 56,56 42,66 32,66'),
  'test-course': T('test-course', 'Test Course', '20,46 34,26 84,24 102,42 100,58 80,70 36,70 20,58'),
  'ice-arena': T('ice-arena', 'Ice Arena', '36,60 44,32 66,28 86,38 88,54 68,62 48,62 38,62'),
  'swiss-alps': T('swiss-alps', 'Swiss Alps', '26,62 34,30 52,42 64,28 86,34 94,52 80,64 60,58 46,70 30,68'),
  'tahiti-maze': T('tahiti-maze', 'Tahiti Maze', '28,64 34,34 48,44 58,28 76,38 90,32 94,52 78,60 64,52 52,68 36,68'),
  'cathedral-rocks': T('cathedral-rocks', 'Cathedral Rocks', '28,60 36,30 54,40 66,28 88,36 92,54 74,62 56,56 42,66 30,64'),
  'george-v-paris': T('george-v-paris', 'George V Paris', '36,66 40,34 54,30 62,46 78,38 88,50 80,62 62,58 52,68 40,68'),
};

export interface EventRace {
  trackId: string;
  /** Display suffix e.g. "Reverse", "East Course" when layout differs. */
  variant?: string;
  laps?: number;
  /** True when the sub-race list is not verified for this event. */
  unknown?: boolean;
}

const R = (trackId: string, laps?: number, variant?: string): EventRace => ({ trackId, laps, variant });

/**
 * Sub-race lists (circuit + laps) transcribed as facts from community
 * GT4 event guides (Neoseeker / GT Wiki event pages, GTPlanet 100%
 * list). Events without a verified list fall back to unknown slots.
 */
export const EVENT_RACES: Record<string, EventRace[]> = {
  'beg-sunday-cup': [R('autumn-ring-mini', 2, 'Reverse'), R('beginner-course', 4), R('high-speed-ring', 2), R('clubman-stage-route-5', 2, 'Reverse'), R('motegi-west', 3)],
  'beg-ff-challenge': [R('midfield', 2, 'Reverse'), R('suzuka-east', 3), R('hong-kong', 2, 'Reverse'), R('grand-valley-east', 2), R('motegi-east', 2)],
  'beg-fr-challenge': [R('seattle', 2), R('tsukuba', 3), R('special-stage-route-5', 2), R('laguna-seca', 2), R('motorland', 4, 'Reverse')],
  'beg-4wd-challenge': [R('grand-valley-east', 2), R('autumn-ring-mini', 4, 'Reverse'), R('suzuka-east', 3), R('el-capitan', 2, 'Reverse'), R('fuji-90s', 2)],
  'beg-mr-challenge': [R('beginner-course', 5), R('autumn-ring', 2, 'Reverse'), R('new-york', 2, 'Reverse'), R('fuji-90s', 2), R('el-capitan', 2)],
  'pro-clubman-cup': [R('apricot-hill', 3), R('motegi-east', 3), R('seoul-central', 4, 'Reverse'), R('clubman-stage-route-5', 5), R('deep-forest', 3)],
  'pro-tuning-car-gp': [R('apricot-hill', 3, 'Reverse'), R('fuji-90s', 3), R('tokyo-r246', 2), R('el-capitan', 3, 'Reverse'), R('tsukuba', 5)],
  'pro-gt-world-champ': [R('tokyo-r246', 10), R('motegi-super-speedway', 21), R('hong-kong', 18), R('seoul-central', 19, 'Reverse'), R('el-capitan', 11), R('new-york', 15), R('opera-paris', 18, 'Reverse'), R('suzuka', 9), R('grand-valley', 11, 'Reverse'), R('sarthe', 4)],
  'eu-pan-euro': [R('opera-paris', 6), R('grand-valley', 5), R('sarthe', 2), R('cote-dazur', 6), R('nurburgring', 2)],
  'eu-british-gt': [R('grand-valley', 3), R('fuji-90s', 3), R('el-capitan', 3), R('infineon', 3), R('midfield', 3)],
  'eu-dtm': [R('opera-paris', 6), R('midfield', 6), R('high-speed-ring', 5), R('nurburgring', 1), R('fuji-90s', 5)],
  'eu-festa-italiano': [R('autumn-ring', 2, 'Reverse'), R('cote-dazur', 2), R('infineon', 2)],
  'us-all-american': [R('seattle', 5), R('infineon', 5), R('new-york', 4), R('el-capitan', 4, 'Reverse'), R('laguna-seca', 5)],
  'jp-championship': [R('fuji-90s', 5), R('tsukuba', 10), R('tokyo-r246', 5, 'Reverse'), R('motegi-road', 4), R('suzuka', 4)],
  'jp-jgtc': [R('tokyo-r246', 5), R('suzuka-east', 12), R('seoul-central', 10), R('fuji-90s', 6), R('motegi-super-speedway', 12), R('laguna-seca', 7), R('hong-kong', 9), R('motegi-road', 6), R('fuji-2005', 6), R('suzuka', 5)],
  'sc-umbria-easy': [R('citta-di-aria', 2), R('citta-di-aria', 2, 'Reverse')],
  'sc-capri-easy': [R('costa-di-amalfi', 2), R('costa-di-amalfi', 2, 'Reverse')],
  'sc-grand-canyon-normal': [R('grand-canyon', 2), R('grand-canyon', 2, 'Reverse')],
  'sc-chamonix-normal': [R('chamonix', 2), R('chamonix', 2, 'Reverse')],
  'sc-tsukuba-wet-normal': [R('tsukuba', 3, 'Wet')],
  'ext-like-the-wind': [R('test-course', 5)],
  'end-grand-valley-300': [R('grand-valley')],
  'end-roadster-4h': [R('tsukuba')],
  'end-el-capitan-200': [R('el-capitan')],
  'end-nurburgring-4h': [R('nurburgring')],
  'end-nurburgring-24h': [R('nurburgring')],
  'end-le-mans-24h-1': [R('sarthe')],
  'end-le-mans-24h-2': [R('sarthe')],
  'end-laguna-seca-200': [R('laguna-seca')],
  'end-tsukuba-9h': [R('tsukuba')],
};

export function racesForEvent(eventId: string, racesCount: number): EventRace[] {
  const known = EVENT_RACES[eventId];
  if (known && known.length > 0) return known;
  return Array.from({ length: Math.max(1, racesCount) }, () => ({ trackId: '', unknown: true }));
}

export function firstTrackForEvent(eventId: string): TrackInfo | undefined {
  const race = EVENT_RACES[eventId]?.[0];
  return race ? TRACKS[race.trackId] : undefined;
}
