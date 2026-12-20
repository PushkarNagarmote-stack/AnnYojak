import { useCallback, useEffect, useMemo, useState } from "react";
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from "./translations";
import { LanguageContext } from "./useLanguage";

const STORAGE_KEY = "annyojak_lang";
const VALID_CODES = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

function readInitialLanguage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_CODES.has(saved)) return saved;
  } catch {
    // localStorage may be unavailable.
  }
  return "en";
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLanguage);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = useCallback((next) => {
    if (!VALID_CODES.has(next)) return;
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const t = useCallback(
    (key, vars) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      const raw = dict[key] ?? TRANSLATIONS.en[key] ?? key;
      if (!vars) return raw;
      return Object.entries(vars).reduce(
        (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, "g"), String(v)),
        raw,
      );
    },
    [lang],
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      languages: SUPPORTED_LANGUAGES,
      t,
    }),
    [lang, setLang, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
