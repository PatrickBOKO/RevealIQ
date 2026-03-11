import { en, TranslationKeys } from './translations/en';
import { es } from './translations/es';
import { fr } from './translations/fr';

export type Language = 'en' | 'es' | 'fr';

export const languages: { code: Language; name: string; nativeName: string }[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
];

export const translations: Record<Language, TranslationKeys> = {
  en,
  es,
  fr,
};

export const defaultLanguage: Language = 'en';

export function getTranslation(lang: Language): TranslationKeys {
  return translations[lang] || translations[defaultLanguage];
}

// Helper to interpolate variables in translation strings
export function interpolate(str: string, params?: Record<string, string | number>): string {
  if (!params) return str;
  
  return str.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return params[key]?.toString() || `{{${key}}}`;
  });
}
