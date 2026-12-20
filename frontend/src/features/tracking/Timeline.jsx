import { HandHeart, PackageCheck, ShieldCheck, Store } from "lucide-react";
import { formatLocalDateTime } from "../../utils/formatters";
import { TimelineEvent } from "./TimelineEvent";

function latestEventOf(events, types) {
  const matches = events.filter((e) => types.includes(e.event_type));
  return matches.length > 0 ? matches[matches.length - 1] : null;
}

export function Timeline({ events = [], batchStatus }) {
  const donorEvt = latestEventOf(events, ["BATCH_AVAILABLE", "BATCH_DRAFT_CREATED"]);
  const offerEvt = latestEventOf(events, ["OFFER_CREATED"]);
  const acceptEvt = latestEventOf(events, ["OFFER_ACCEPTED"]);
  const collectedEvt = latestEventOf(events, ["BATCH_COLLECTED"]);
  const deliveredEvt = latestEventOf(events, ["BATCH_DELIVERED"]);

  const stages = [
    {
      stage: "Donor",
      title: donorEvt?.event_type === "BATCH_DRAFT_CREATED" ? "Batch drafted" : "Surplus batch listed",
      status: donorEvt?.event_type === "BATCH_DRAFT_CREATED" ? "DRAFT" : "AVAILABLE",
      confirmed: Boolean(donorEvt),
      timestamp: donorEvt?.occurred_at,
      actor: donorEvt?.actor_organization_name,
      notes: donorEvt?.notes || "Awaiting batch publication.",
      icon: Store,
    },
    {
      stage: "AnnYojak",
      title: offerEvt ? "Matched & offer dispatched" : "Ready for NGO matching & offer",
      status: offerEvt ? "OFFERED" : undefined,
      confirmed: Boolean(offerEvt),
      timestamp: offerEvt?.occurred_at,
      actor: offerEvt?.actor_organization_name,
      notes:
        offerEvt?.notes ||
        "Planned: run deterministic matching and send an offer to an eligible recipient.",
      icon: ShieldCheck,
    },
    {
      stage: "NGO",
      title: collectedEvt
        ? "Batch collected from donor"
        : acceptEvt
          ? "Offer accepted — pickup scheduled"
          : "Recipient acceptance & pickup",
      status: collectedEvt ? "COLLECTED" : acceptEvt ? "ACCEPTED" : undefined,
      confirmed: Boolean(acceptEvt || collectedEvt),
      timestamp: (collectedEvt || acceptEvt)?.occurred_at,
      actor: (collectedEvt || acceptEvt)?.actor_organization_name,
      notes:
        (collectedEvt || acceptEvt)?.notes ||
        "Planned: recipient accepts offer, reserves capacity, and confirms pickup.",
      icon: PackageCheck,
    },
    {
      stage: "Recipient",
      title: deliveredEvt ? "Food delivered to recipients" : "Final distribution & delivery",
      status: deliveredEvt ? "DELIVERED" : undefined,
      confirmed: Boolean(deliveredEvt),
      timestamp: deliveredEvt?.occurred_at,
      actor: deliveredEvt?.actor_organization_name,
      notes:
        deliveredEvt?.notes ||
        "Planned: recipient confirms final delivery to close the rescue journey.",
      icon: HandHeart,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Rescue Chain: Donor → AnnYojak → NGO → Recipient
          </p>
          {batchStatus && (
            <span className="text-xs font-medium text-ink-muted">
              Current status: <strong className="text-ink">{batchStatus}</strong>
            </span>
          )}
        </div>
        <ol className="space-y-5">
          {stages.map((item, idx) => (
            <TimelineEvent
              key={item.stage}
              {...item}
              isLast={idx === stages.length - 1}
            />
          ))}
        </ol>
      </div>

      <div className="border-t border-border pt-5">
        <h4 className="text-sm font-semibold text-ink">
          Timestamped Event Log ({events.length})
        </h4>
        {events.length === 0 ? (
          <p className="mt-2 text-xs text-ink-muted">No recorded events yet.</p>
        ) : (
          <ol className="mt-3 space-y-2.5">
            {events.map((evt) => (
              <li
                key={evt.id}
                className="flex flex-col gap-1 rounded-xl border border-border bg-canvas px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-bold uppercase tracking-wider text-forest-800">
                    {evt.event_type}
                  </span>
                  <p className="mt-0.5 text-ink">{evt.notes || "Event logged."}</p>
                  {evt.actor_organization_name && (
                    <p className="mt-0.5 text-ink-subtle">Actor: {evt.actor_organization_name}</p>
                  )}
                </div>
                <time className="shrink-0 font-medium tabular-nums text-ink-subtle">
                  {formatLocalDateTime(evt.occurred_at)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
