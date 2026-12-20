const DIMENSION_META = [
  { key: "distance", label: "Distance Proximity", barClass: "bg-forest-800" },
  { key: "capacity", label: "Capacity Fit", barClass: "bg-leaf-600" },
  { key: "time", label: "Time / Collection Feasibility", barClass: "bg-urgency-amber" },
  { key: "availability", label: "Operating / Pickup Window", barClass: "bg-sky-600" },
];

export function MatchScoreBreakdown({ breakdown, weights }) {
  if (!breakdown) return null;

  return (
    <div className="space-y-2.5" aria-label="Match score breakdown">
      {DIMENSION_META.map(({ key, label, barClass }) => {
        const value = Math.max(0, Math.min(100, Number(breakdown[key] ?? 0)));
        const weightPct = weights?.[key] !== undefined ? Math.round(weights[key] * 100) : null;

        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink-muted">
                {label}
                {weightPct !== null && (
                  <span className="ml-1 text-ink-subtle">({weightPct}%)</span>
                )}
              </span>
              <span className="font-semibold tabular-nums text-ink">{value.toFixed(0)}/100</span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-stone-200/80"
              role="progressbar"
              aria-label={label}
              aria-valuenow={Math.round(value)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all ${barClass}`}
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
