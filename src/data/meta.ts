export const DATASET_META = {
  datasetVersion: '1.10.0-seed.1',
  schemaVersion: 1,
  gameVersion: 'Gran Turismo 4 Spec II v1.10 (Randomizer)',
  lastUpdated: '2026-12-25',
  sources: [
    {
      name: 'GT4 Spec II v1.10 Official Changelog (TheAdmiester)',
      url: 'https://theadmiester.co.uk/specii/',
      note: 'Conferma le 4 nuove auto v1.10, AWD swap, race length multiplier, fix Suzuki GSX-R/4 e progressione sblocco eventi.',
    },
    {
      name: 'Nenkai / GTSpecDB & GT Modding Hub',
      url: 'https://github.com/Nenkai/GTSpecDB',
      note: 'Strumento consigliato per estrarre l’intero database SpecDB dalla ISO GT4 Spec II in SQLite/CSV/JSON.',
    },
    {
      name: 'Wiki GT4 & Ricerca Community A-Spec (GTPlanet / StrategyWiki)',
      url: 'https://www.gtplanet.net/',
      note: 'Struttura eventi GT Mode e modello empirico calcolo punti A-Spec (peso/potenza, gomme anteriori, downforce, nitro escluso).',
    },
  ],
  disclaimer:
    'Nessun dato mancante viene inventato: ogni voce del catalogo e ogni evento riporta il proprio stato di verifica (verificato, parziale o non verificato).',
} as const;
