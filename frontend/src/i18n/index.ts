import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';

/**
 * English only for now. To add Hindi or Bengali later: add hi.json / bn.json
 * with the same keys, register them under `resources`, and add a switcher.
 */
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: 'en',
  fallbackLng: 'en',
  initAsync: false,
  interpolation: { escapeValue: false }, // React already escapes output
});

export default i18n;
