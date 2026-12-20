import { useLanguage } from "../i18n/useLanguage";
import { BATCH_STATUS_META } from "../utils/constants";

export function StatusBadge({ status }) {
  const { t } = useLanguage();
  const key = String(status || "").toUpperCase();
  const meta = BATCH_STATUS_META[key] || {
    label: status || "Unknown",
    className: "bg-stone-100 text-stone-700 ring-stone-300",
  };
  const label = BATCH_STATUS_META[key] ? t(`status.${key}`) : meta.label;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.className}`}
    >
      {label}
    </span>
  );
}
