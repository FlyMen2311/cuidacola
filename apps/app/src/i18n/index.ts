import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import es from './es.json';

const resources = { es: { translation: es } };
const preferred = getLocales()[0]?.languageCode;

export const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources,
  lng: preferred && preferred in resources ? preferred : 'es',
  fallbackLng: 'es',
  initAsync: false,
  interpolation: { escapeValue: false },
});
