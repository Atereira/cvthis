import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";

export const resources = {
  en: { translation: en },
} as const;

const supported = Object.keys(resources);
const browserLanguage = navigator.language.split("-")[0];

let language = "en";
if (supported.includes(browserLanguage)) {
  language = browserLanguage;
}

i18n.use(initReactI18next).init({
  resources,
  lng: language,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
