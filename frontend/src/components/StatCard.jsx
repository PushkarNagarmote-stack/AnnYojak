export function StatCard({ label, value, hint, icon: Icon, tone = "default" }) {
  const toneStyles = {
    default: "bg-accent-lime text-neutral-950",
    leaf: "bg-card-secondary text-card-fg",
    amber: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
    red: "bg-red-100 text-urgency-red dark:bg-red-500/15 dark:text-red-300",
    neutral: "bg-muted text-ink-muted",
  };

  return (
    <div className="card rounded-2xl p-5 transition-all hover:border-accent-lime/60">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            {label}
          </p>
          <p className="mt-2.5 text-3xl font-bold tracking-[-0.03em] text-ink tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              toneStyles[tone] || toneStyles.default
            }`}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      {hint && <p className="mt-3 text-xs leading-5 text-ink-muted">{hint}</p>}
    </div>
  );
}
