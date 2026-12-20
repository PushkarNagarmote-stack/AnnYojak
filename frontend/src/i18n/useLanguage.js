import { createContext, useContext } from "react";
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from "./translations";

export const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  languages: SUPPORTED_LANGUAGES,
  t: (key, vars) => {
    const raw = TRANSLATIONS.en[key] ?? key;
    if (!vars) return raw;
    return Object.entries(vars).reduce(
      (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, "g"), String(v)),
      raw,
    );
  },
});

export function useLanguage() {
  return useContext(LanguageContext);
}
