import { CheckCircle2, CircleDashed } from "lucide-react";
import { StatusBadge } from "../../components/StatusBadge";
import { formatLocalDateTime } from "../../utils/formatters";

export function TimelineEvent({
  stage,
  title,
  status,
  confirmed,
  timestamp,
  actor,
  notes,
  icon: Icon,
  isLast = false,
}) {
  return (
    <li className="relative flex gap-4">
      {!isLast && (
        <span
          className={`absolute left-5 top-11 h-[calc(100%-1rem)] w-0.5 ${
            confirmed ? "bg-leaf-600/50" : "border-l-2 border-dashed border-stone-300"
          }`}
          aria-hidden="true"
        />
      )}
      <div
        className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          confirmed
            ? "bg-forest-900 text-white"
            : "border border-dashed border-stone-400 bg-canvas text-ink-subtle"
        }`}
      >
        {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
      </div>

      <div className="flex-1 rounded-xl border border-border bg-canvas p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-forest-800">
              {stage}
            </span>
            {status && <StatusBadge status={status} />}
          </div>
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold ${
              confirmed ? "text-leaf-600" : "text-ink-subtle"
            }`}
          >
            {confirmed ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Confirmed
              </>
            ) : (
              <>
                <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
                Planned
              </>
            )}
          </span>
        </div>

        <h4 className="mt-2 text-sm font-semibold text-ink">{title}</h4>
        {notes && <p className="mt-1 text-xs leading-5 text-ink-muted">{notes}</p>}

        {(timestamp || actor) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-subtle">
            {timestamp && <span className="tabular-nums">{formatLocalDateTime(timestamp)}</span>}
            {actor && <span>Actor: {actor}</span>}
          </div>
        )}
      </div>
    </li>
  );
}
