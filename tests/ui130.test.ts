import { describe, expect, it } from 'vitest';
import { setupAdvice } from '../src/domain/upgradeAdvisor';
import { translate } from '../src/i18n/messages';

describe('v1.3.0 simplification', () => {
  it('bottom-nav labels are short in both languages', () => {
    for (const locale of ['en', 'it'] as const) {
      for (const key of ['nav.map', 'nav.garage', 'nav.events', 'nav.licenses', 'nav.more'] as const) {
        expect(translate(locale, key).length).toBeLessThanOrEqual(8);
      }
    }
  });
  it('setup values are localised, no English residue in Italian', () => {
    const itRows = setupAdvice('MR', 'Tarmac', 1150, 'it').map((r) => r.value).join(' ');
    expect(itRows).toContain('calma il retrotreno');
    expect(itRows).not.toMatch(/\bcalm\b|bound|rebound|autoset so|raise until/);
    const enRows = setupAdvice('MR', 'Tarmac', 1150, 'en').map((r) => r.value).join(' ');
    expect(enRows).not.toMatch(/calma|frenata|marcia/);
  });
  it('part status chips are short', () => {
    for (const locale of ['en', 'it'] as const) {
      for (const key of ['parts.statusAvailable', 'parts.statusUnavailable', 'parts.statusFactory', 'parts.statusVerify'] as const) {
        expect(translate(locale, key).length).toBeLessThanOrEqual(15);
      }
    }
  });
});
