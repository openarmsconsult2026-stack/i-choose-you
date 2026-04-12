import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './en.json';
import es from './es.json';

const LANGUAGE_KEY = 'app_language';

let defaultLang = 'en';

// Detect device locale safely (avoid SSR crash)
try {
  if (Platform.OS !== 'web' || typeof window !== 'undefined') {
    const Localization = require('expo-localization');
    const deviceLocale = Localization.getLocales()[0]?.languageCode ?? 'en';
    defaultLang = deviceLocale === 'es' ? 'es' : 'en';
  }
} catch {
  // Fallback to English
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
  },
  lng: defaultLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

// Load saved language preference (only in client context)
if (typeof window !== 'undefined') {
  AsyncStorage.getItem(LANGUAGE_KEY).then(lang => {
    if (lang && (lang === 'en' || lang === 'es')) {
      i18n.changeLanguage(lang);
    }
  }).catch(() => {});
}

export async function setLanguage(lang: 'en' | 'es') {
  await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  await i18n.changeLanguage(lang);
}

export default i18n;
