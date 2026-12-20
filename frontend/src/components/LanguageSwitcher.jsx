import { Globe } from "lucide-react";
import { useLanguage } from "../i18n/useLanguage";

export function LanguageSwitcher({ className = "" }) {
  const { lang, setLang, languages, t } = useLanguage();

  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-full border border-border bg-canvas p-0.5 ${className}`}
      role="group"
      aria-label={t("common.language")}
    >
      <Globe className="ml-1.5 mr-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
      {languages.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLang(item.code)}
            aria-pressed={active}
            title={item.nativeName}
            className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-4 transition-colors ${
              active
                ? "bg-accent-lime text-neutral-950"
                : "text-ink-muted hover:bg-muted hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
