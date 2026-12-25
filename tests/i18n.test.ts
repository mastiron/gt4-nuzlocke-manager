import { describe, expect, it } from 'vitest';
import { GAME_EVENTS } from '../src/data/events';
import { EVENT_NOTE_TRANSLATIONS_EN } from '../src/i18n/dataNotes';
import { MESSAGES, detectLocale, translate, type MessageKey } from '../src/i18n/messages';

describe('detectLocale', () => {
  it('riconosce italiano e inglese con regione', () => {
    expect(detectLocale(['it-IT'])).toBe('it');
    expect(detectLocale(['en-US'])).toBe('en');
    expect(detectLocale(['it'])).toBe('it');
    expect(detectLocale(['EN-gb'])).toBe('en');
  });

  it('lingue non supportate ricadono sull\'inglese', () => {
    expect(detectLocale(['de-DE'])).toBe('en');
    expect(detectLocale(['fr-FR', 'es-ES'])).toBe('en');
  });

  it('in una lista mista vince la prima lingua supportata', () => {
    expect(detectLocale(['de-DE', 'it-IT', 'en-US'])).toBe('it');
    expect(detectLocale(['de-DE', 'en-US', 'it-IT'])).toBe('en');
  });

  it('lista vuota o assente: inglese', () => {
    expect(detectLocale([])).toBe('en');
    expect(detectLocale(undefined)).toBe('en');
    expect(detectLocale(null)).toBe('en');
  });
});

describe('dizionari EN/IT', () => {
  it('parità completa delle chiavi tra inglese e italiano', () => {
    const enKeys = Object.keys(MESSAGES.en).sort();
    const itKeys = Object.keys(MESSAGES.it).sort();
    expect(itKeys).toEqual(enKeys);
  });

  it('nessun valore vuoto o solo spazi', () => {
    for (const locale of ['en', 'it'] as const) {
      for (const [key, value] of Object.entries(MESSAGES[locale])) {
        expect(value.trim().length, `${locale}:${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('stessi placeholder {nome} in EN e IT per ogni chiave', () => {
    const placeholders = (text: string) =>
      [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(MESSAGES.en) as MessageKey[]) {
      expect(placeholders(MESSAGES.it[key]), key).toEqual(placeholders(MESSAGES.en[key]));
    }
  });
});

describe('copertura traduzioni note evento', () => {
  it('ogni regulations.notes in GAME_EVENTS ha una traduzione EN', () => {
    const notes = GAME_EVENTS.map((event) => event.regulations.notes).filter(
      (note): note is string => typeof note === 'string' && note.length > 0,
    );
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) {
      expect(EVENT_NOTE_TRANSLATIONS_EN[note], note).toBeTruthy();
      expect(EVENT_NOTE_TRANSLATIONS_EN[note].trim().length, note).toBeGreaterThan(0);
    }
  });
});

describe('translate', () => {
  it('interpola le variabili {nome} in entrambe le lingue', () => {
    expect(translate('en', 'app.alivePill', { alive: 3, max: 6 })).toBe('3/6 alive');
    expect(translate('it', 'app.alivePill', { alive: 3, max: 6 })).toBe('3/6 vive');
    expect(translate('en', 'domain.elimLoss', { position: 4 })).toBe('Defeat (position 4)');
    expect(translate('it', 'domain.elimLoss', { position: 4 })).toBe('Sconfitta (posizione 4°)');
  });

  it('senza variabili restituisce il template; variabili mancanti restano segnaposto', () => {
    expect(translate('en', 'nav.garage')).toBe('Garage');
    expect(translate('en', 'app.alivePill')).toBe('{alive}/{max} alive');
    expect(translate('en', 'app.alivePill', { alive: 3 })).toBe('3/{max} alive');
  });

  it('fallback: chiave sconosciuta restituisce la chiave stessa, senza eccezioni', () => {
    const unknown = 'chiave.inesistente' as MessageKey;
    expect(translate('en', unknown)).toBe('chiave.inesistente');
    expect(translate('it', unknown)).toBe('chiave.inesistente');
  });
});
