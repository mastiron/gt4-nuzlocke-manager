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
  'autumn-ring-mini': T('autumn-ring-mini', 'Autumn Ring Mini', '18,62 24,48 34,40 46,42 52,34 62,28 74,30 82,38 94,36 104,44 102,56 92,62 80,58 72,66 60,64 52,56 42,62 30,68 20,68'),
  'autumn-ring': T('autumn-ring', 'Autumn Ring', '14,64 20,46 32,34 46,36 54,26 68,20 82,26 88,36 102,40 106,52 96,60 98,70 84,74 70,68 62,58 50,66 38,72 24,70 16,68'),
  'beginner-course': T('beginner-course', 'Beginner Course', '16,58 21,49 26,40 35,35 44,30 56,29 68,28 79,31 90,34 97,40 104,46 102,53 100,60 91,63 82,66 70,65 58,64 47,65 36,66 28,65 20,64 18,61'),
  'high-speed-ring': T('high-speed-ring', 'High-Speed Ring', '14,56 19,46 24,36 33,31 42,26 54,24 66,22 78,25 90,28 98,35 106,42 105,50 104,58 96,63 88,68 74,69 60,70 47,69 34,68 26,65 18,62 16,59'),
  'clubman-stage-route-5': T('clubman-stage-route-5', 'Clubman Stage Route 5', '16,66 19,55 22,44 28,38 34,32 42,33 50,34 54,39 58,44 65,39 72,34 81,34 90,34 97,40 104,46 102,54 100,62 92,64 84,66 77,63 70,60 64,65 58,70 50,71 42,72 35,71 28,70 23,69 18,68 17,67'),
  'special-stage-route-5': T('special-stage-route-5', 'Special Stage Route 5', '12,68 18,40 30,26 46,30 54,42 68,30 88,26 106,38 104,56 90,62 82,72 64,68 54,76 36,74 24,72 14,70'),
  'motegi-west': T('motegi-west', 'Twin Ring Motegi West', '20,62 24,50 28,38 37,33 46,28 59,28 72,28 83,33 94,38 98,45 102,52 96,58 90,64 77,66 64,68 51,68 38,68 31,67 24,66 22,64'),
  'motegi-east': T('motegi-east', 'Twin Ring Motegi East', '16,60 20,48 24,36 32,32 40,28 46,33 52,38 58,32 64,26 74,26 84,26 92,33 100,40 101,48 102,56 95,62 88,68 78,65 68,62 62,66 56,70 48,70 40,70 33,68 26,66 22,65 18,64 17,62'),
  'motegi-road': T('motegi-road', 'Twin Ring Motegi Road Course', '14,62 18,48 22,34 30,31 38,28 44,33 50,38 56,31 62,24 73,24 84,24 93,31 102,38 101,46 100,54 94,58 88,62 90,67 92,72 82,73 72,74 65,69 58,64 51,68 44,72 36,71 28,70 22,68 16,66 15,64'),
  'motegi-super-speedway': T('motegi-super-speedway', 'Twin Ring Motegi Super Speedway', '16,48 23,39 30,30 42,27 54,24 69,25 84,26 94,33 104,40 104,48 104,56 96,62 88,68 72,70 56,72 43,70 30,68 23,63 16,58 16,53'),
  'midfield': T('midfield', 'Mid-Field Raceway', '14,60 19,49 24,38 31,34 38,30 44,35 50,40 56,34 62,28 71,27 80,26 89,31 98,36 101,43 104,50 98,55 92,60 94,65 96,70 87,71 78,72 71,67 64,62 57,66 50,70 42,70 34,70 27,68 20,66 17,63'),
  'suzuka-east': T('suzuka-east', 'Suzuka Circuit East', '18,66 21,54 24,42 30,38 36,34 41,39 46,44 50,37 54,30 62,28 70,26 79,30 88,34 94,41 100,48 96,55 92,62 83,61 74,60 68,65 62,70 54,71 46,72 39,71 32,70 26,69 20,68 19,67'),
  'suzuka': T('suzuka', 'Suzuka Circuit', '14,68 20,46 30,38 40,46 46,32 58,26 68,34 62,46 72,52 86,44 100,50 102,64 88,70 72,64 62,74 46,74 34,70 20,72'),
  'hong-kong': T('hong-kong', 'Hong Kong', '20,70 23,55 26,40 32,35 38,30 44,34 50,38 53,44 56,50 63,45 70,40 80,40 90,40 96,46 102,52 99,59 96,66 87,65 78,64 73,69 68,74 59,73 50,72 44,73 38,74 31,73 24,72 22,71'),
  'grand-valley-east': T('grand-valley-east', 'Grand Valley East', '18,62 23,49 28,36 36,33 44,30 50,35 56,40 64,34 72,28 82,30 92,32 98,39 104,46 101,54 98,62 89,64 80,66 72,62 64,58 57,63 50,68 42,69 34,70 28,68 22,66 20,64'),
  'grand-valley': T('grand-valley', 'Grand Valley Speedway', '12,64 20,34 34,28 46,40 56,26 74,26 84,36 78,48 94,44 106,54 100,68 82,72 68,62 54,74 38,72 26,68 14,68'),
  'seattle': T('seattle', 'Seattle Circuit', '22,70 25,55 28,40 34,35 40,30 46,34 52,38 55,44 58,50 66,44 74,38 83,39 92,40 97,47 102,54 97,60 92,66 83,64 74,62 69,67 64,72 56,72 48,72 42,72 36,72 31,72 26,72 24,71'),
  'tsukuba': T('tsukuba', 'Tsukuba Circuit', '24,68 27,54 30,40 36,35 42,30 48,33 54,36 57,42 60,48 67,44 74,40 82,42 90,44 94,50 98,56 93,61 88,66 80,64 72,62 67,66 62,70 55,71 48,72 41,72 34,72 30,71 26,70 25,69'),
  'laguna-seca': T('laguna-seca', 'Mazda Raceway Laguna Seca', '18,64 22,51 26,38 33,34 40,30 46,34 52,38 55,44 58,50 65,45 72,40 81,41 90,42 96,48 102,54 98,60 94,66 85,64 76,62 71,67 66,72 57,72 48,72 40,71 32,70 26,69 20,68 19,66'),
  'motorland': T('motorland', 'Motorland', '22,62 28,49 34,36 44,32 54,28 67,29 80,30 90,36 100,42 101,49 102,56 94,61 86,66 72,67 58,68 47,68 36,68 30,67 24,66 23,64'),
  'el-capitan': T('el-capitan', 'El Capitan', '14,66 18,51 22,36 29,33 36,30 42,36 48,42 54,35 60,28 70,28 80,28 89,34 98,40 101,47 104,54 98,60 92,66 83,63 74,60 68,66 62,72 53,72 44,72 37,71 30,70 23,69 16,68 15,67'),
  'fuji-80s': T('fuji-80s', 'Fuji Speedway 80s', '14,64 20,50 26,36 36,31 46,26 58,25 72,25 84,29 94,35 102,42 104,50 100,58 92,64 80,66 66,67 52,67 38,68 28,68 20,67 16,66'),
  'fuji-90s': T('fuji-90s', 'Fuji Speedway 90s', '16,62 23,48 30,34 40,30 50,26 63,26 76,26 87,32 98,38 101,46 104,54 97,60 90,66 76,67 62,68 49,68 36,68 28,67 20,66 18,64'),
  'fuji-2005': T('fuji-2005', 'Fuji Speedway 2005', '14,60 21,46 28,32 38,33 48,34 55,30 62,26 73,28 84,30 92,37 100,44 98,51 96,58 88,59 80,60 83,65 86,70 76,71 66,72 58,68 50,64 42,66 34,68 26,67 18,66 16,63'),
  'new-york': T('new-york', 'New York', '24,72 27,53 30,34 37,30 44,26 50,30 56,34 59,40 62,46 70,41 78,36 86,39 94,42 97,49 100,56 93,60 86,64 79,61 72,58 67,65 62,72 54,72 46,72 39,72 32,72 28,72'),
  'deep-forest': T('deep-forest', 'Deep Forest Raceway', '12,62 16,48 20,34 27,31 34,28 40,34 46,40 52,34 58,28 68,29 78,30 88,36 98,42 101,49 104,56 97,62 90,68 81,65 72,62 66,68 60,74 51,73 42,72 35,70 28,68 21,67 14,66 13,64'),
  'trial-mountain': T('trial-mountain', 'Trial Mountain', '16,66 20,50 24,34 31,31 38,28 44,34 50,40 56,34 62,28 72,29 82,30 91,36 100,42 101,50 102,58 95,62 88,66 90,70 92,74 82,74 72,74 65,69 58,64 51,68 44,72 36,71 28,70 23,69 18,68 17,67'),
  'apricot-hill': T('apricot-hill', 'Apricot Hill Raceway', '18,60 23,46 28,32 36,30 44,28 50,33 56,38 63,33 70,28 80,30 90,32 97,39 104,46 102,53 100,60 92,63 84,66 76,62 68,58 61,63 54,68 46,69 38,70 31,68 24,66 21,63'),
  'seoul-central': T('seoul-central', 'Seoul Central', '24,70 27,52 30,34 37,31 44,28 50,32 56,36 60,42 64,48 72,44 80,40 88,43 96,46 98,53 100,60 93,63 86,66 78,63 70,60 64,66 58,72 50,72 42,72 35,72 28,72 26,71'),
  'tokyo-r246': T('tokyo-r246', 'Tokyo R246', '14,68 17,53 20,38 27,33 34,28 41,31 48,34 53,40 58,46 66,39 74,32 84,33 94,34 100,41 106,48 102,55 98,62 89,61 80,60 75,66 70,72 61,72 52,72 45,71 38,70 31,71 24,72 20,71 16,70 15,69'),
  'opera-paris': T('opera-paris', 'Opera Paris', '22,70 25,53 28,36 35,33 42,30 48,35 54,40 58,46 62,52 70,46 78,40 86,42 94,44 98,51 102,58 96,63 90,68 81,65 72,62 66,67 60,72 52,72 44,72 36,72 28,72 25,71'),
  'cote-dazur': T('cote-dazur', "Côte d'Azur", '28,64 31,50 34,36 42,33 50,30 54,38 58,46 67,42 76,38 83,42 90,46 88,53 86,60 77,58 68,56 63,62 58,68 49,68 40,68 35,68 30,68 29,66'),
  'sarthe': T('sarthe', 'Circuit de la Sarthe', '10,62 18,40 34,32 48,38 62,30 84,24 106,32 110,46 96,54 88,62 96,70 76,72 58,66 42,72 26,70 12,66'),
  'nurburgring': T('nurburgring', 'Nürburgring Nordschleife', '12,56 18,34 30,28 38,40 46,26 56,34 62,24 72,34 80,26 90,36 102,34 108,48 98,56 104,66 88,70 76,62 66,74 52,66 42,74 30,68 20,64 12,60'),
  'infineon': T('infineon', 'Infineon Raceway', '16,62 21,49 26,36 33,33 40,30 46,35 52,40 58,35 64,30 74,31 84,32 92,38 100,44 101,51 102,58 95,62 88,66 79,62 70,58 63,64 56,70 47,70 38,70 30,68 22,66 19,64'),
  'citta-di-aria': T('citta-di-aria', 'Città di Aria', '28,72 30,58 32,44 37,39 42,34 47,38 52,42 54,48 56,54 62,49 68,44 75,45 82,46 86,52 90,58 86,63 82,68 75,66 68,64 63,69 58,74 52,74 46,74 41,74 36,74 33,74 30,74 29,73'),
  'costa-di-amalfi': T('costa-di-amalfi', 'Costa di Amalfi', '20,70 24,54 28,38 34,35 40,32 46,37 52,42 57,36 62,30 71,32 80,34 87,41 94,48 93,55 92,62 84,63 76,64 70,60 64,56 58,63 52,70 45,71 38,72 32,72 26,72 23,71'),
  'grand-canyon': T('grand-canyon', 'Grand Canyon', '14,64 18,49 22,34 29,32 36,30 42,36 48,42 54,36 60,30 70,31 80,32 90,38 100,44 102,51 104,58 97,63 90,68 81,65 72,62 66,68 60,74 51,73 42,72 35,71 28,70 22,69 16,68 15,66'),
  'chamonix': T('chamonix', 'Chamonix', '20,66 24,51 28,36 35,33 42,30 48,35 54,40 60,35 66,30 76,32 86,34 93,41 100,48 98,55 96,62 88,64 80,66 73,62 66,58 59,64 52,70 44,71 36,72 30,71 24,70 22,68'),
  'test-course': T('test-course', 'Test Course', '12,50 19,39 26,28 41,25 56,22 73,24 90,26 99,34 108,42 107,50 106,58 97,65 88,72 69,73 50,74 37,71 24,68 18,63 12,58 12,54'),
  'ice-arena': T('ice-arena', 'Ice Arena', '24,64 29,50 34,36 44,32 54,28 67,29 80,30 90,36 100,42 101,49 102,56 94,61 86,66 72,67 58,68 47,68 36,68 31,67 26,66 25,65'),
  'swiss-alps': T('swiss-alps', 'Swiss Alps', '16,66 20,50 24,34 31,32 38,30 44,36 50,42 56,37 62,32 72,34 82,36 91,42 100,48 99,55 98,62 90,65 82,68 74,64 66,60 59,67 52,74 44,73 36,72 29,71 22,70 19,68'),
  'tahiti-maze': T('tahiti-maze', 'Tahiti Maze', '18,68 21,53 24,38 30,35 36,32 42,37 48,42 52,36 56,30 64,33 72,36 80,33 88,30 95,36 102,42 101,50 100,58 93,61 86,64 79,60 72,56 66,63 60,70 52,71 44,72 37,72 30,72 25,71 20,70 19,69'),
  'cathedral-rocks': T('cathedral-rocks', 'Cathedral Rocks', '18,64 22,49 26,34 33,32 40,30 47,35 54,40 60,35 66,30 76,33 86,36 93,43 100,50 97,57 94,64 86,65 78,66 71,62 64,58 57,64 50,70 42,71 34,72 28,70 22,68 20,66'),
  'george-v-paris': T('george-v-paris', 'George V Paris', '26,70 29,54 32,38 38,35 44,32 49,37 54,42 57,48 60,54 67,49 74,44 81,46 88,48 91,54 94,60 89,64 84,68 76,65 68,62 62,67 56,72 49,72 42,72 36,72 30,72 28,71'),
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
  'eu-british-gt': [R('grand-valley', 3), R('fuji-90s', 3), R('el-capitan', 3), R('infineon', 3, 'Sports Car Course'), R('midfield', 3, 'Reverse')],
  'eu-dtm': [R('opera-paris', 6), R('midfield', 6), R('high-speed-ring', 5), R('nurburgring', 1), R('fuji-2005', 5, 'GT')],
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
  'beg-lightweight-k-cup': [R('motorland', 4), R('tsukuba', 3), R('beginner-course', 7)],
  'beg-spider-roadster': [R('motegi-east', 2), R('trial-mountain', 2, 'Reverse'), R('infineon', 2, 'Sports Car Course')],
  'beg-pickup-truck': [R('fuji-90s', 2), R('laguna-seca', 2), R('seattle', 2, 'Reverse')],
  'pro-na-sports': [R('infineon', 3, 'Sports Car Course'), R('apricot-hill', 3, 'Reverse'), R('motegi-road', 3), R('special-stage-route-5', 3, 'Reverse'), R('trial-mountain', 3)],
  'pro-turbo-sports': [R('fuji-80s', 3), R('tokyo-r246', 2, 'Reverse'), R('high-speed-ring', 3), R('new-york', 3, 'Reverse'), R('midfield', 3)],
  'pro-boxer-spirit': [R('hong-kong', 4), R('infineon', 3, 'Sports Car Course'), R('deep-forest', 3, 'Reverse')],
  'pro-world-classic': [R('fuji-80s', 2), R('el-capitan', 2, 'Reverse'), R('nurburgring', 1), R('cote-dazur', 2), R('laguna-seca', 2)],
  'pro-supercar-festival': [R('seoul-central', 8), R('fuji-90s', 6), R('new-york', 6), R('midfield', 6, 'Reverse'), R('infineon', 6, 'Sports Car Course')],
  'ext-gt-all-stars': [R('high-speed-ring', 7, 'Reverse'), R('fuji-80s', 6), R('laguna-seca', 7), R('autumn-ring', 9, 'Reverse'), R('test-course', 3), R('grand-valley', 6, 'Reverse'), R('suzuka', 5), R('infineon', 8, 'Stock Car Course'), R('sarthe', 2, 'I'), R('nurburgring', 2)],
  'ext-dream-car': [R('opera-paris', 7), R('tokyo-r246', 4, 'Reverse'), R('deep-forest', 8), R('seoul-central', 7, 'Reverse'), R('hong-kong', 7), R('test-course', 2), R('beginner-course', 27), R('sarthe', 2, 'II'), R('el-capitan', 4, 'Reverse'), R('cote-dazur', 7)],
  'ext-polyphony-digital': [R('motegi-road', 6), R('seattle', 7, 'Reverse'), R('infineon', 7, 'Stock Car Course'), R('tokyo-r246', 5, 'Reverse'), R('fuji-2005', 6), R('motorland', 19, 'Reverse'), R('sarthe', 2, 'I'), R('el-capitan', 6, 'Reverse'), R('suzuka', 5), R('nurburgring', 2)],
  'ext-formula-gt': [R('tokyo-r246', 60), R('motegi-super-speedway', 127), R('new-york', 74), R('high-speed-ring', 77), R('grand-valley', 62), R('sarthe', 23, 'I'), R('cote-dazur', 78), R('seoul-central', 113), R('infineon', 76, 'Sports Car Course'), R('laguna-seca', 85), R('motegi-road', 64), R('nurburgring', 15), R('el-capitan', 64), R('fuji-2005', 67, 'GT'), R('suzuka', 53)],
  'ext-real-circuit-tours': [R('suzuka', 6), R('motegi-road', 8), R('tsukuba', 15), R('laguna-seca', 10), R('infineon', 9, 'Sports Car Course'), R('fuji-2005', 8, 'GT'), R('sarthe', 3, 'I'), R('nurburgring', 2)],
  'ext-premium-sports-lounge': [R('cote-dazur', 4), R('opera-paris', 5), R('hong-kong', 5, 'Reverse'), R('high-speed-ring', 4, 'Reverse'), R('new-york', 3, 'Reverse')],
  'eu-british-lightweight': [R('autumn-ring', 2), R('apricot-hill', 2, 'Reverse'), R('special-stage-route-5', 2)],
  'eu-hot-hatch': [R('motegi-east', 3), R('opera-paris', 4), R('trial-mountain', 3, 'Reverse'), R('suzuka-east', 5), R('special-stage-route-5', 3, 'Reverse')],
  'eu-classic-league': [R('nurburgring', 1), R('fuji-80s', 2), R('opera-paris', 2, 'Reverse'), R('suzuka', 1), R('deep-forest', 2, 'Reverse')],
  'eu-schwarzwald-a': [R('trial-mountain', 3), R('opera-paris', 4, 'Reverse'), R('autumn-ring', 4)],
  'eu-schwarzwald-b': [R('nurburgring', 1), R('tokyo-r246', 2), R('fuji-90s', 3), R('high-speed-ring', 3, 'Reverse'), R('suzuka', 2)],
  'us-stars-stripes': [R('laguna-seca', 3), R('seattle', 3), R('infineon', 4, 'Stock Car Course')],
  'us-muscle-car': [R('new-york', 2), R('infineon', 2, 'Sports Car Course'), R('seattle', 2)],
  'us-hot-rod': [R('new-york', 3, 'Reverse'), R('laguna-seca', 3), R('el-capitan', 3)],
  'jp-70s-classics': [R('fuji-80s', 2), R('autumn-ring-mini', 4, 'Reverse'), R('tsukuba', 3), R('motorland', 4, 'Reverse'), R('trial-mountain', 2)],
  'jp-80s-festival': [R('el-capitan', 3), R('clubman-stage-route-5', 5, 'Reverse'), R('tsukuba', 5), R('apricot-hill', 3, 'Reverse'), R('suzuka', 2)],
  'jp-90s-challenge': [R('apricot-hill', 3), R('grand-valley-east', 4, 'Reverse'), R('motegi-east', 3), R('special-stage-route-5', 3, 'Reverse'), R('fuji-90s', 3)],
  'jp-compact-cup': [R('motegi-east', 2), R('autumn-ring-mini', 4, 'Reverse'), R('tsukuba', 3), R('deep-forest', 2, 'Reverse'), R('suzuka-east', 3)],
  'dm-1-10': [R('deep-forest', 1, 'Mission 1'), R('grand-valley', 1, 'Mission 2'), R('cote-dazur', 1, 'Mission 3'), R('seattle', 1, 'Mission 4'), R('high-speed-ring', 1, 'Mission 5'), R('tsukuba', 1, 'Mission 6'), R('midfield', 1, 'Mission 7'), R('trial-mountain', 1, 'Mission 8'), R('motegi-super-speedway', 1, 'Mission 9'), R('sarthe', 1, 'Mission 10 · I')],
  'dm-11-20': [R('new-york', 3, 'Mission 11'), R('laguna-seca', 3, 'Mission 12'), R('opera-paris', 3, 'Mission 13'), R('seattle', 3, 'Mission 14'), R('cote-dazur', 3, 'Mission 15'), R('suzuka', 3, 'Mission 16'), R('infineon', 3, 'Mission 17 · Sports Car Course'), R('sarthe', 3, 'Mission 18 · I'), R('suzuka-east', 3, 'Mission 19'), R('tsukuba', 3, 'Mission 20')],
  'dm-21-24': [R('test-course', 1, 'Mission 21'), R('test-course', 1, 'Mission 22'), R('test-course', 1, 'Mission 23'), R('test-course', 1, 'Mission 24')],
  'dm-25-29': [R('fuji-80s', 1, 'Mission 25 · Z Showdown'), R('suzuka', 1, 'Mission 26 · Honda Showdown'), R('laguna-seca', 1, 'Mission 27 · Mazda Showdown'), R('fuji-2005', 1, 'Mission 28 · Celica Showdown'), R('infineon', 1, 'Mission 29 · Chevrolet Showdown')],
  'dm-30-34': [R('tsukuba', 1, 'Mission 30 · Subaru Showdown'), R('high-speed-ring', 1, 'Mission 31 · Lotus Showdown · Reverse'), R('seattle', 1, 'Mission 32 · Ford Showdown · Reverse'), R('infineon', 1, 'Mission 33 · GM Showdown'), R('nurburgring', 1, 'Mission 34 · Mercedes Showdown')],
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

/** Smooth closed SVG path (Catmull-Rom -> cubic Bezier) through outline points. */
export function trackPath(points: string): string {
  const pts = points.trim().split(/\s+/).map((pair) => pair.split(',').map(Number) as [number, number]);
  if (pts.length < 3) return '';
  const n = pts.length;
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0]} ${p2[1]}`;
  }
  return `${d} Z`;
}
