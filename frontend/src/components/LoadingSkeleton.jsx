export function LoadingSkeleton({ rows = 3, variant = "card" }) {
  if (variant === "stats") {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Loading metrics">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="card p-5 animate-pulse">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="h-3 w-24 rounded bg-stone-200" />
                <div className="h-7 w-16 rounded bg-stone-200" />
              </div>
              <div className="h-10 w-10 rounded-xl bg-stone-200" />
            </div>
            <div className="mt-4 h-3 w-36 rounded bg-stone-100" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="card divide-y divide-border p-5 animate-pulse" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-2/5 rounded bg-stone-200" />
            <div className="h-3 w-3/5 rounded bg-stone-100" />
          </div>
          <div className="h-6 w-20 rounded-full bg-stone-200" />
        </div>
      ))}
    </div>
  );
}
