import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import fr from './locales/fr.json';
import ar from './locales/ar.json';

const STORAGE_LANG_KEY = 'port-logistics-lang';

function getStoredLanguage(): string {
  try {
    const stored = localStorage.getItem(STORAGE_LANG_KEY);
    if (stored === 'en' || stored === 'fr' || stored === 'ar') return stored;
  } catch {
    /* ignore */
  }
  return 'en';
}

export type Locale = 'en' | 'fr' | 'ar';

export const localeLabels: Record<Locale, string> = {
  en: 'EN',
  fr: 'FR',
  ar: 'العربية',
};

export function setStoredLanguage(lng: Locale) {
  localStorage.setItem(STORAGE_LANG_KEY, lng);
}

export function isRtl(lng: string): boolean {
  return lng === 'ar';
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr }, ar: { translation: ar } },
  lng: getStoredLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  const dir = isRtl(lng) ? 'rtl' : 'ltr';
  document.documentElement.dir = dir;
  document.documentElement.lang = lng === 'ar' ? 'ar' : lng === 'fr' ? 'fr' : 'en';
  if (lng === 'en' || lng === 'fr' || lng === 'ar') setStoredLanguage(lng);
});

// Set initial dir/lang
const initial = i18n.language;
document.documentElement.dir = isRtl(initial) ? 'rtl' : 'ltr';
document.documentElement.lang = initial === 'ar' ? 'ar' : initial === 'fr' ? 'fr' : 'en';

export default i18n;
