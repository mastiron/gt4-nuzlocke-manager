import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  detectLocale,
  translate,
  type Locale,
  type MessageKey,
  type TranslateVars,
} from './messages';

export type { Locale, MessageKey } from './messages';
export { detectLocale, translate, intlLocale } from './messages';

/** Preferenza utente: automatica (lingua dispositivo) o forzata. */
export type LanguagePreference = 'auto' | Locale;

const STORAGE_KEY = 'gt4-nuzlocke-language';

function readStoredPreference(): LanguagePreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'it' || stored === 'auto') return stored;
  } catch {
    // localStorage non disponibile (incognito/permessi): si usa l'automatica.
  }
  return 'auto';
}

function deviceLanguages(): readonly string[] {
  // Su web e nella WebView Capacitor, navigator.languages riflette la lingua
  // di sistema del dispositivo: niente plugin nativo aggiuntivo necessario.
  if (typeof navigator === 'undefined') return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

interface I18nContextValue {
  locale: Locale;
  preference: LanguagePreference;
  setPreference: (preference: LanguagePreference) => void;
  t: (key: MessageKey, vars?: TranslateVars) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<LanguagePreference>(readStoredPreference);
  const [deviceLocale, setDeviceLocale] = useState<Locale>(() => detectLocale(deviceLanguages()));

  // Se l'utente cambia la lingua del dispositivo a runtime, l'automatica segue.
  useEffect(() => {
    const onLanguageChange = () => setDeviceLocale(detectLocale(deviceLanguages()));
    window.addEventListener('languagechange', onLanguageChange);
    return () => window.removeEventListener('languagechange', onLanguageChange);
  }, []);

  const locale: Locale = preference === 'auto' ? deviceLocale : preference;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = translate(locale, 'app.title');
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta) meta.content = translate(locale, 'app.metaDescription');
  }, [locale]);

  const setPreference = useCallback((next: LanguagePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Persistenza best-effort: la scelta vale comunque per la sessione.
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      preference,
      setPreference,
      t: (key, vars) => translate(locale, key, vars),
    }),
    [locale, preference, setPreference],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>');
  return ctx;
}
