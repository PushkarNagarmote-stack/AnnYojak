import { useLanguage } from "../i18n/useLanguage";
import { URGENCY_META } from "../utils/constants";

export function UrgencyBadge({ level, score }) {
  const { t } = useLanguage();
  const key = String(level || "").toUpperCase();
  const meta = URGENCY_META[key] || {
    label: level || "Unknown",
    className: "bg-stone-100 text-stone-700 ring-stone-300",
    dotClass: "bg-stone-500",
  };
  const label = URGENCY_META[key] ? t(`urgency.${key}`) : meta.label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.className}`}
      title={t("common.urgencyDisclaimer")}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      <span>{label}</span>
      {score !== undefined && score !== null && (
        <span className="tabular-nums opacity-80">({Math.round(Number(score))})</span>
      )}
    </span>
  );
}
