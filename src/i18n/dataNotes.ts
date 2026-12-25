import type { Locale } from './messages';
import type { LicenseInfo, StarterLicenseId } from '../domain/types';

/**
 * Traduzioni delle note testuali del dataset seed (regolamenti evento,
 * patenti starter, metadata). Il dataset resta in italiano come sorgente;
 * qui vivono le versioni inglesi mostrate in UI. Un test verifica che
 * ogni nota di regolamento presente nel dataset abbia la traduzione EN.
 */

const EVENT_NOTE_EN: Record<string, string> = {
  'Asfalto bagnato.': 'Wet tarmac.',
  'Auto stradali ad alta potenza (verifica requisito CV minimo in gioco).':
    'High-power road cars (check the minimum HP requirement in game).',
  'Auto stradali di lusso / ad alte prestazioni.': 'Luxury / high-performance road cars.',
  'Auto tedesche fascia alta.': 'High-end German cars.',
  'Auto tedesche fascia media.': 'Mid-range German cars.',
  'Campionato auto da sogno/race touring.': 'Dream car / race touring championship.',
  'Campionato lungo da 10 gare (spesso contro LMP/Gruppo C).':
    'Long 10-race championship (often against LMP/Group C cars).',
  'Endurance 24 ore sul Nordschleife.': '24-hour endurance on the Nordschleife.',
  'Endurance 4 ore sul Nordschleife.': '4-hour endurance on the Nordschleife.',
  'Endurance 60 giri.': '60-lap endurance.',
  'Endurance 9 ore su Tsukuba.': '9-hour endurance at Tsukuba.',
  'Endurance 90 giri.': '90-lap endurance.',
  'Endurance su El Capitan.': 'Endurance at El Capitan.',
  'Gara 1 vs 1 su Costa d’Amalfi.': '1 vs 1 race at Costa di Amalfi.',
  'Gara 1 vs 1 su asfalto.': '1 vs 1 race on tarmac.',
  'Gara ad altissima velocità su Test Course.': 'Very high-speed race at the Test Course.',
  'Gare su circuiti reali.': 'Races on real-world circuits.',
  'Layout con chicane (2000s).': 'Layout with chicanes (2000s).',
  'Layout senza chicane (1990s).': 'Layout without chicanes (1990s).',
  'Missioni con auto fornita dal gioco (non consumano slot garage).':
    'Missions with a car provided by the game (they do not use garage slots).',
  'Missioni con auto fornita dal gioco.': 'Missions with a car provided by the game.',
  'Missioni finali (inclusa Mission 34).': 'Final missions (including Mission 34).',
  'Muscle car americane classiche.': 'Classic American muscle cars.',
  'Nessuna restrizione particolare.': 'No particular restriction.',
  'Nessuna restrizione veicolo.': 'No vehicle restriction.',
  'Obbligatorie gomme Dirt.': 'Dirt tires required.',
  'Obbligatorie gomme Snow.': 'Snow tires required.',
  'Solo Formula Gran Turismo in pratica per competitività.':
    'Formula Gran Turismo only in practice, for competitiveness.',
  'Solo Kei Car (lunghezza <= 3400 mm).': 'Kei cars only (length <= 3400 mm).',
  'Solo Mazda MX-5 / Roadster.': 'Mazda MX-5 / Roadster only.',
  'Solo auto DTM / touring tedesche.': 'DTM / German touring cars only.',
  'Solo auto GT500/GT300 o equivalenti.': 'GT500/GT300 cars or equivalents only.',
  'Solo auto americane ammesse alla categoria Hot Rod.':
    'American cars eligible for the Hot Rod category only.',
  'Solo auto americane.': 'American cars only.',
  'Solo auto aperte / convertible.': 'Open-top / convertible cars only.',
  'Solo auto britanniche leggere.': 'Lightweight British cars only.',
  'Solo auto classiche (anno <= 1970).': 'Classic cars only (year <= 1970).',
  'Solo auto giapponesi 1980-1989.': 'Japanese cars from 1980-1989 only.',
  'Solo auto giapponesi 1990-1999.': 'Japanese cars from 1990-1999 only.',
  'Solo auto giapponesi <= 1979.': 'Japanese cars up to 1979 only.',
  'Solo auto italiane.': 'Italian cars only.',
  'Solo auto non-Race (controllare restrizione esatta in gioco).':
    'Non-Race cars only (check the exact restriction in game).',
  'Solo auto sovralimentate (Turbo/Supercharged).': 'Forced-induction cars only (Turbo/Supercharged).',
  'Solo auto stradali / non modificate (verifica Spec II).':
    'Road / unmodified cars only (verify in Spec II).',
  'Solo auto stradali/normali/tuner (tipicamente).': 'Road/normal/tuner cars only (typically).',
  'Solo classiche europee <= 1970.': 'European classics up to 1970 only.',
  'Solo compatte giapponesi.': 'Japanese compact cars only.',
  'Solo compatte sportive europee.': 'European sport compact cars only.',
  'Solo costruttori britannici (verifica manuale brand).':
    'British manufacturers only (verify brands manually).',
  'Solo costruttori europei.': 'European manufacturers only.',
  'Solo costruttori giapponesi.': 'Japanese manufacturers only.',
  'Solo motore centrale (MR).': 'Mid-engine (MR) only.',
  'Solo motori aspirati (NA).': 'Naturally aspirated (NA) engines only.',
  'Solo motori boxer (Subaru, RUF).': 'Boxer engines only (Subaru, RUF).',
  'Solo pickup / sport truck.': 'Pickups / sport trucks only.',
  'Solo trazione anteriore (FF).': 'Front-wheel drive (FF) only.',
  'Solo trazione integrale (4WD).': 'All-wheel drive (4WD) only.',
  'Solo trazione posteriore (FR).': 'Rear-wheel drive (FR) only.',
};

export function localizeEventNote(note: string | undefined, locale: Locale): string | undefined {
  if (!note) return undefined;
  if (locale === 'it') return note;
  return EVENT_NOTE_EN[note] ?? note;
}

/** Esposto per il test di copertura traduzioni del dataset. */
export const EVENT_NOTE_TRANSLATIONS_EN = EVENT_NOTE_EN;

const LICENSE_TEXT_EN: Record<
  StarterLicenseId,
  { description: string; vanillaBronzePrizeNote: string; randomizerNote: string }
> = {
  B: {
    description: 'Starter B license (Bronze): unlocks the base Beginner events and the first Randomizer car slot.',
    vanillaBronzePrizeNote: "In vanilla GT4: Volkswagen Lupo 1.4 '02 (in Randomizer: a random car).",
    randomizerNote: 'Select from the catalog the car actually rolled by the Randomizer.',
  },
  A: {
    description: 'Starter A license (Bronze): second starter car from the Randomizer pool.',
    vanillaBronzePrizeNote: "In vanilla GT4: Pontiac Sunfire GXP Concept '02 (in Randomizer: a random car).",
    randomizerNote: 'Select from the catalog the car actually rolled by the Randomizer.',
  },
  IB: {
    description: 'Starter IB license (Bronze): in Spec II it helps unlock the Extreme hall early.',
    vanillaBronzePrizeNote: 'In vanilla GT4: Nike One 2022 (in Randomizer: a random car).',
    randomizerNote: 'Select from the catalog the car actually rolled by the Randomizer.',
  },
  IA: {
    description: 'Starter IA license (Bronze): fourth starter car in the Nuzlocke ruleset.',
    vanillaBronzePrizeNote: "In vanilla GT4: Nismo 270R '94 (in Randomizer: a random car).",
    randomizerNote: 'Select from the catalog the car actually rolled by the Randomizer.',
  },
};

export function localizeLicense(license: LicenseInfo, locale: Locale): LicenseInfo {
  if (locale === 'it') return license;
  const text = LICENSE_TEXT_EN[license.id];
  return text ? { ...license, ...text } : license;
}

export const DATASET_DISCLAIMER: Record<Locale, string> = {
  en: 'No missing data is invented: every catalog entry and event carries its own verification status (verified, partial, or unverified).',
  it: 'Nessun dato mancante viene inventato: ogni voce del catalogo e ogni evento riporta il proprio stato di verifica (verificato, parziale o non verificato).',
};

/** Note sorgenti dataset, indicizzate per URL (stabile), in EN; IT = originale in meta.ts. */
export const DATASET_SOURCE_NOTES_EN: Record<string, string> = {
  'https://theadmiester.co.uk/specii/':
    'Confirms the 4 new v1.10 cars, AWD swap, race length multiplier, Suzuki GSX-R/4 fix, and event unlock progression.',
  'https://github.com/Nenkai/GTSpecDB':
    'Recommended tool to extract the full SpecDB database from your GT4 Spec II ISO as SQLite/CSV/JSON.',
  'https://www.gtplanet.net/':
    'GT Mode event structure and the empirical A-Spec points model (weight/power, front tires, downforce, nitrous excluded).',
};

export const DATASET_SOURCE_NAMES_EN: Record<string, string> = {
  'https://www.gtplanet.net/': 'GT4 Wiki & A-Spec community research (GTPlanet / StrategyWiki)',
};
