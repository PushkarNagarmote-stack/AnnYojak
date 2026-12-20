import { Link } from "react-router-dom";
import { Clock, Edit3, Eye } from "lucide-react";
import { StatusBadge } from "../../components/StatusBadge";
import { UrgencyBadge } from "../../components/UrgencyBadge";
import {
  CATEGORY_LABELS,
  EDITABLE_BATCH_STATUSES,
  STORAGE_LABELS,
} from "../../utils/constants";
import {
  formatLocalDateTime,
  formatRemainingMinutes,
  minutesUntil,
} from "../../utils/formatters";

export function BatchTable({ batches, showEdit = true }) {
  return (
    <div className="space-y-4">
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-left text-sm">
            <thead className="bg-canvas text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <tr>
                <th className="px-5 py-3.5">Food Batch</th>
                <th className="px-4 py-3.5">Quantity</th>
                <th className="px-4 py-3.5">Storage</th>
                <th className="px-4 py-3.5">Safe Until (Local)</th>
                <th className="px-4 py-3.5">Urgency</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {batches.map((batch) => {
                const isTerminal =
                  batch.status === "DELIVERED" || batch.status === "CANCELLED";
                const rem =
                  batch.remaining_minutes !== null && batch.remaining_minutes !== undefined
                    ? batch.remaining_minutes
                    : minutesUntil(batch.safe_until);
                const editable = showEdit && EDITABLE_BATCH_STATUSES.includes(batch.status);
                return (
                  <tr key={batch.id} className="transition-colors hover:bg-canvas/70">
                    <td className="px-5 py-4">
                      <Link
                        to={`/donor/batches/${batch.id}`}
                        className="font-semibold text-forest-900 hover:underline"
                      >
                        {batch.food_name}
                      </Link>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        {CATEGORY_LABELS[batch.category] || batch.category} ·{" "}
                        {batch.pickup_location?.address_label || "No address"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-medium tabular-nums text-ink">
                      {batch.quantity} {batch.unit}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-ink-muted">
                      {STORAGE_LABELS[batch.storage_condition] || batch.storage_condition}
                      {batch.storage_temperature_c !== null &&
                      batch.storage_temperature_c !== undefined
                        ? ` (${batch.storage_temperature_c}°C)`
                        : ""}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <p className="tabular-nums text-ink">{formatLocalDateTime(batch.safe_until)}</p>
                      {!isTerminal && (
                        <p
                          className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium ${
                            rem !== null && rem <= 0
                              ? "text-urgency-red"
                              : rem !== null && rem <= 120
                                ? "text-urgency-amber"
                                : "text-ink-subtle"
                          }`}
                        >
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatRemainingMinutes(rem)}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      {batch.urgency_level ? (
                        <UrgencyBadge level={batch.urgency_level} score={batch.urgency_score} />
                      ) : (
                        <span className="text-xs text-ink-subtle">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <StatusBadge status={batch.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/donor/batches/${batch.id}`}
                          className="btn-ghost px-2.5 py-1.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </Link>
                        {editable && (
                          <Link
                            to={`/donor/batches/${batch.id}/edit`}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:hidden">
        {batches.map((batch) => {
          const isTerminal =
            batch.status === "DELIVERED" || batch.status === "CANCELLED";
          const rem =
            batch.remaining_minutes !== null && batch.remaining_minutes !== undefined
              ? batch.remaining_minutes
              : minutesUntil(batch.safe_until);
          const editable = showEdit && EDITABLE_BATCH_STATUSES.includes(batch.status);
          return (
            <article key={batch.id} className="card space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={`/donor/batches/${batch.id}`}
                    className="block truncate text-base font-semibold text-forest-900 hover:underline"
                  >
                    {batch.food_name}
                  </Link>
                  <p className="text-xs text-ink-subtle">
                    {CATEGORY_LABELS[batch.category] || batch.category} · {batch.quantity}{" "}
                    {batch.unit}
                  </p>
                </div>
                <StatusBadge status={batch.status} />
              </div>

              {batch.urgency_level && (
                <div>
                  <UrgencyBadge level={batch.urgency_level} score={batch.urgency_score} />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-canvas p-3 text-xs">
                <div>
                  <span className="text-ink-subtle">Safe until</span>
                  <p className="mt-0.5 font-medium tabular-nums text-ink">
                    {formatLocalDateTime(batch.safe_until)}
                  </p>
                </div>
                <div>
                  <span className="text-ink-subtle">Time remaining</span>
                  <p
                    className={`mt-0.5 font-semibold ${
                      !isTerminal && rem !== null && rem <= 0 ? "text-urgency-red" : "text-ink"
                    }`}
                  >
                    {isTerminal ? "Completed" : formatRemainingMinutes(rem)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Link to={`/donor/batches/${batch.id}`} className="btn-ghost px-3 py-1.5 text-xs">
                  View Details
                </Link>
                {editable && (
                  <Link
                    to={`/donor/batches/${batch.id}/edit`}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Edit
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
