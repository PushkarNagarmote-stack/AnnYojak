export const URGENCY_LEVEL_OPTIONS = [
  { value: "LOW", label: "Low (0–24)" },
  { value: "MEDIUM", label: "Medium (25–49)" },
  { value: "HIGH", label: "High (50–74)" },
  { value: "CRITICAL", label: "Critical (75–100)" },
  { value: "EXPIRED", label: "Expired" },
];

export function computeUrgencyPreview({ safeUntilIso, category, storageCondition, rules }) {
  if (!rules || !safeUntilIso) return null;
  const safeMs = new Date(safeUntilIso).getTime();
  if (Number.isNaN(safeMs)) return null;

  const remainingMinutes = (safeMs - Date.now()) / 60000;
  const windowMinutes =
    rules.base_planning_windows_minutes?.[category] ??
    rules.default_planning_window_minutes ??
    720;

  if (remainingMinutes <= 0) {
    return {
      score: 100,
      level: "EXPIRED",
      remainingMinutes: 0,
      windowMinutes,
      multiplier: rules.storage_urgency_multipliers?.[storageCondition] ?? 1.0,
    };
  }

  const multiplier = rules.storage_urgency_multipliers?.[storageCondition] ?? 1.0;
  const baseScore = Math.max(0, 100 * (1 - remainingMinutes / windowMinutes));
  const score = Math.round(Math.max(0, Math.min(100, baseScore * multiplier)));

  let level = "LOW";
  if (score >= 75) level = "CRITICAL";
  else if (score >= 50) level = "HIGH";
  else if (score >= 25) level = "MEDIUM";

  return {
    score,
    level,
    remainingMinutes: Math.round(remainingMinutes * 10) / 10,
    windowMinutes,
    multiplier,
  };
}
