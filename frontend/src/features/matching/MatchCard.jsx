import { Clock, MapPin, PackageCheck, Sparkles } from "lucide-react";
import { MatchScoreBreakdown } from "./MatchScoreBreakdown";

export function MatchCard({
  match,
  weights,
  footerAction,
  aiExplanation = null,
  aiLoading = false,
  onExplain,
}) {
  const rankTone =
    match.rank === 1
      ? "bg-forest-900 text-white"
      : match.rank === 2
        ? "bg-forest-100 text-forest-900"
        : "bg-stone-100 text-stone-800";

  const colWin = match.collection_window || {};
  const tz = match.operating_hours?.timezone || "";

  return (
    <article className="card flex flex-col justify-between p-5 transition-shadow hover:shadow-md">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${rankTone}`}
              >
                Rank #{match.rank}
              </span>
              <h4 className="truncate text-base font-semibold text-ink">
                {match.organization_name}
              </h4>
            </div>
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-subtle">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{match.address_label || "Location configured"}</span>
            </p>
          </div>

          <div className="shrink-0 rounded-xl bg-forest-50 px-3 py-1.5 text-center ring-1 ring-inset ring-forest-700/15">
            <p className="text-lg font-bold tabular-nums leading-none text-forest-900">
              {Number(match.match_score).toFixed(1)}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest-800">
              Match
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-canvas p-3 text-xs">
          <div>
            <dt className="text-ink-subtle">Distance</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-ink">
              ~{Number(match.distance_km).toFixed(1)} km
            </dd>
          </div>
          <div>
            <dt className="text-ink-subtle">Available</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-semibold tabular-nums text-ink">
              <PackageCheck className="h-3.5 w-3.5 text-leaf-600" aria-hidden="true" />
              {match.capacity_available} {match.capacity_unit}
            </dd>
          </div>
          <div>
            <dt className="text-ink-subtle">Est. Pickup</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-semibold tabular-nums text-ink">
              <Clock className="h-3.5 w-3.5 text-urgency-amber" aria-hidden="true" />
              ~{Math.round(match.estimated_pickup_minutes)}m
            </dd>
          </div>
        </dl>

        <MatchScoreBreakdown breakdown={match.score_breakdown} weights={weights} />

        {match.reasons?.length > 0 && (
          <div className="border-t border-border pt-3">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Why Recommended
            </p>
            <ul className="space-y-1 text-xs leading-5 text-ink-muted">
              {match.reasons.map((reason, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf-600" aria-hidden="true" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {colWin.start && colWin.end && (
          <p className="text-[11px] text-ink-subtle">
            Collection window: {colWin.start}–{colWin.end} {tz}
          </p>
        )}

        {onExplain && (
          <div className="space-y-2 border-t border-border pt-3">
            {!aiExplanation ? (
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => onExplain(match)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-800 hover:underline disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {aiLoading ? "Generating summary..." : "Explain score summary"}
              </button>
            ) : (
              <div className="rounded-lg border border-forest-700/15 bg-forest-50/60 p-3 text-xs leading-5 text-forest-950">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-semibold text-forest-900">
                    {aiExplanation.fallback
                      ? "Summary (Deterministic Fallback)"
                      : `AI Summary (${aiExplanation.provider})`}
                  </span>
                </div>
                <p>{aiExplanation.explanation}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        {footerAction || null}
      </div>
    </article>
  );
}
