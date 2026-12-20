import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Info,
  LogIn,
  MapPin,
  Send,
  Sparkles,
  Thermometer,
  Trash2,
} from "lucide-react";
import { AppShell } from "../components/AppShell";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { StatusBadge } from "../components/StatusBadge";
import { UrgencyBadge } from "../components/UrgencyBadge";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { MatchCard } from "../features/matching/MatchCard";
import { Timeline } from "../features/tracking/Timeline";
import {
  createOffer,
  explainMatchWithAi,
  findBatchMatches,
  getBatch,
  getBatchTimeline,
  listBatchOffers,
  updateBatch,
} from "../services/api";
import {
  CATEGORY_LABELS,
  EDITABLE_BATCH_STATUSES,
  ROLES,
  STORAGE_LABELS,
} from "../utils/constants";
import {
  formatLocalDateTime,
  formatRemainingMinutes,
  minutesUntil,
} from "../utils/formatters";

export function BatchDetailPage() {
  const { batchId } = useParams();
  const { isAuthenticated, authLoading, session } = useAuth();
  const { showToast } = useToast();

  const [batch, setBatch] = useState(null);
  const [events, setEvents] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const [matchResult, setMatchResult] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState("");
  const [showExcluded, setShowExcluded] = useState(false);
  const [offerTarget, setOfferTarget] = useState(null);
  const [sendingOffer, setSendingOffer] = useState(false);
  const [explanations, setExplanations] = useState({});
  const [explainingId, setExplainingId] = useState("");

  const canViewOffers = session?.role === ROLES.DONOR || session?.role === ROLES.ADMIN;

  const loadDetail = useCallback(async () => {
    if (!isAuthenticated || !batchId) return;
    setLoading(true);
    setError("");
    try {
      const [batchData, timelineData, offersData] = await Promise.all([
        getBatch(batchId),
        getBatchTimeline(batchId),
        canViewOffers ? listBatchOffers(batchId).catch(() => ({ offers: [] })) : Promise.resolve({ offers: [] }),
      ]);
      setBatch(batchData.batch);
      setEvents(timelineData.events || []);
      setOffers(offersData.offers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load batch details.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, batchId, canViewOffers]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (!batch || batch.status === "DELIVERED" || batch.status === "CANCELLED" || batch.status === "EXPIRED") {
      return;
    }
    const interval = window.setInterval(() => {
      setTick((t) => t + 1);
      const mins = minutesUntil(batch.safe_until);
      if (mins !== null && mins <= 0) {
        loadDetail();
      }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [batch, loadDetail]);

  const handleStatusChange = async (nextStatus, successTitle) => {
    setActionBusy(true);
    try {
      await updateBatch(batchId, { status: nextStatus });
      showToast({ title: successTitle, message: `Batch status updated to ${nextStatus}.`, tone: "success" });
      await loadDetail();
    } catch (err) {
      showToast({
        title: "Update failed",
        message: err instanceof Error ? err.message : "Could not update batch status.",
        tone: "error",
      });
      await loadDetail();
    } finally {
      setActionBusy(false);
      setCancelOpen(false);
    }
  };

  const handleRunMatching = async () => {
    setMatchLoading(true);
    setMatchError("");
    try {
      const data = await findBatchMatches(batchId, true);
      setMatchResult(data);
      setExplanations({});
      if (data.batch) {
        setBatch((prev) => ({ ...(prev || {}), ...data.batch }));
      }
      showToast({
        title:
          data.matches?.length > 0
            ? `Found ${data.matches.length} top match${data.matches.length === 1 ? "" : "es"}`
            : "No eligible recipients found",
        message: `Evaluated ${data.evaluated_count} organization(s).`,
        tone: data.matches?.length > 0 ? "success" : "info",
      });
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : "Unable to calculate matches.");
      await loadDetail();
    } finally {
      setMatchLoading(false);
    }
  };

  const handleExplainMatch = async (match) => {
    setExplainingId(match.recipient_id);
    try {
      const data = await explainMatchWithAi(batchId, match.recipient_id);
      setExplanations((prev) => ({ ...prev, [match.recipient_id]: data }));
    } catch (err) {
      showToast({
        title: "Could not explain match",
        message: err instanceof Error ? err.message : "Explanation unavailable.",
        tone: "error",
      });
    } finally {
      setExplainingId("");
    }
  };

  const handleConfirmSendOffer = async () => {
    if (!offerTarget) return;
    setSendingOffer(true);
    try {
      await createOffer(batchId, offerTarget.recipient_id);
      showToast({
        title: "Offer dispatched",
        message: `Sent offer to ${offerTarget.organization_name}.`,
        tone: "success",
      });
      setOfferTarget(null);
      await loadDetail();
    } catch (err) {
      showToast({
        title: "Could not send offer",
        message: err instanceof Error ? err.message : "Offer dispatch failed.",
        tone: "error",
      });
      setOfferTarget(null);
      await loadDetail();
    } finally {
      setSendingOffer(false);
    }
  };

  const canModify =
    batch &&
    !batch.is_expired &&
    EDITABLE_BATCH_STATUSES.includes(batch.status) &&
    (session?.role === ROLES.ADMIN || session?.id === batch.donor_id);

  const canMatch =
    batch &&
    !batch.is_expired &&
    ["AVAILABLE", "OFFERED", "DECLINED"].includes(batch.status) &&
    (session?.role === ROLES.ADMIN || session?.id === batch.donor_id);

  const openOfferedIds = new Set(
    offers.filter((o) => o.status === "OFFERED").map((o) => o.recipient_id),
  );

  const remaining = tick >= 0 ? minutesUntil(batch?.safe_until) : null;
  const isTerminalNonExpired = batch?.status === "DELIVERED" || batch?.status === "CANCELLED";

  return (
    <AppShell
      title={batch?.food_name || "Batch Details"}
      subtitle={batch?.donor_organization_name || "Inspect batch metadata, matching, offers, and rescue chain."}
      defaultRole={ROLES.DONOR}
      actions={
        <Link to="/donor" className="btn-secondary text-xs sm:text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Batches
        </Link>
      }
    >
      {authLoading ? (
        <LoadingSkeleton rows={4} />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={LogIn}
          title="Sign in to view batch details"
          description="Batch records and rescue events are protected by role and ownership authorization."
          action={
            <Link to={`/login?role=${ROLES.DONOR}`} className="btn-primary text-sm">
              Sign In
            </Link>
          }
        />
      ) : loading ? (
        <LoadingSkeleton rows={5} />
      ) : error ? (
        <ErrorPanel title="Unable to load batch" message={error} onRetry={loadDetail} />
      ) : !batch ? null : (
        <div className="space-y-6">
          {batch.is_expired && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-urgency-red" aria-hidden="true" />
              <div>
                <p className="font-semibold">Expired — Locked from Offers & Matching</p>
                <p className="mt-0.5 text-xs leading-5 text-red-900/90">
                  The safe-consumption deadline has passed. Backend enforcement prevents edits, new
                  offers, and matching recommendations for this batch.
                </p>
              </div>
            </div>
          )}

          <section className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-2xl font-bold tracking-tight text-ink">{batch.food_name}</h2>
                  <StatusBadge status={batch.status} />
                  {batch.urgency_level && (
                    <UrgencyBadge level={batch.urgency_level} score={batch.urgency_score} />
                  )}
                </div>
                <p className="mt-1 text-sm text-ink-muted">
                  {CATEGORY_LABELS[batch.category] || batch.category} · {batch.quantity}{" "}
                  {batch.unit}
                  {batch.donor_organization_name ? ` · ${batch.donor_organization_name}` : ""}
                </p>
              </div>

              {canModify && (
                <div className="flex flex-wrap gap-2">
                  {batch.status === "DRAFT" && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleStatusChange("AVAILABLE", "Batch published")}
                      className="btn-primary text-xs sm:text-sm"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Publish
                    </button>
                  )}
                  <Link
                    to={`/donor/batches/${batch.id}/edit`}
                    className="btn-secondary text-xs sm:text-sm"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setCancelOpen(true)}
                    className="btn-ghost text-xs text-urgency-red hover:bg-red-50 hover:text-urgency-red sm:text-sm"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-border bg-canvas p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Prepared (Local Time)
                </dt>
                <dd className="mt-1.5 text-sm font-semibold tabular-nums text-ink">
                  {formatLocalDateTime(batch.prepared_at)}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-canvas p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Safe Until (Local Time)
                </dt>
                <dd className="mt-1.5 text-sm font-semibold tabular-nums text-ink">
                  {formatLocalDateTime(batch.safe_until)}
                  {!isTerminalNonExpired && (
                    <span
                      className={`ml-2 text-xs font-semibold ${
                        remaining !== null && remaining <= 0
                          ? "text-urgency-red"
                          : "text-forest-800"
                      }`}
                    >
                      ({formatRemainingMinutes(remaining)})
                    </span>
                  )}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-canvas p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  <Thermometer className="h-3.5 w-3.5" aria-hidden="true" />
                  Storage
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {STORAGE_LABELS[batch.storage_condition] || batch.storage_condition}
                  {batch.storage_temperature_c !== null && batch.storage_temperature_c !== undefined
                    ? ` · ${batch.storage_temperature_c} °C`
                    : ""}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-canvas p-4 sm:col-span-2">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Pickup Location
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {batch.pickup_location?.address_label || "—"}
                  <span className="ml-2 text-xs font-normal tabular-nums text-ink-subtle">
                    ({batch.pickup_location?.lat}, {batch.pickup_location?.lng})
                  </span>
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-canvas p-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Urgency Planning Window
                </dt>
                <dd className="mt-1.5 text-sm font-semibold tabular-nums text-ink">
                  {batch.planning_window_minutes
                    ? `${Math.round(batch.planning_window_minutes / 60)}h baseline`
                    : "—"}
                  {batch.urgency_score !== null && batch.urgency_score !== undefined && (
                    <span className="ml-2 text-xs font-normal text-ink-muted">
                      Score {batch.urgency_score}/100
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-forest-700/15 bg-forest-50/70 p-3.5 text-xs leading-5 text-forest-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest-800" aria-hidden="true" />
              <p>
                Urgency scores are deterministic redistribution-priority planning indicators — not
                food-safety certification.
              </p>
            </div>

            {batch.notes && (
              <div className="mt-5 rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Handling Notes
                </p>
                <p className="mt-1 text-sm leading-6 text-ink-muted">{batch.notes}</p>
              </div>
            )}

            {batch.image_url && (
              <div className="mt-5 overflow-hidden rounded-xl border border-border">
                <img
                  src={batch.image_url}
                  alt={batch.food_name}
                  className="max-h-72 w-full object-cover"
                />
              </div>
            )}
          </section>

          {(canMatch || matchResult) && (
            <section className="card space-y-5 p-6 sm:p-8" aria-labelledby="matching-heading">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h3 id="matching-heading" className="flex items-center gap-2 text-lg font-semibold text-ink">
                    <Sparkles className="h-5 w-5 text-forest-800" aria-hidden="true" />
                    Dynamic NGO Matching
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    Filters inactive, closed, unit-mismatched, over-capacity, too-distant, and
                    time-infeasible recipients before ranking up to three best matches.
                  </p>
                </div>
                {canMatch && (
                  <button
                    type="button"
                    disabled={matchLoading}
                    onClick={handleRunMatching}
                    className="btn-primary shrink-0 text-sm"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {matchLoading
                      ? "Evaluating NGOs..."
                      : matchResult
                        ? "Recalculate Matches"
                        : "Find Top Matches"}
                  </button>
                )}
              </div>

              {matchLoading && <LoadingSkeleton rows={3} />}

              {!matchLoading && matchError && (
                <ErrorPanel
                  title="Matching failed"
                  message={matchError}
                  onRetry={canMatch ? handleRunMatching : undefined}
                />
              )}

              {!matchLoading && !matchError && !matchResult && (
                <p className="text-sm text-ink-muted">
                  Run matching to evaluate all recipient organizations using Haversine distance
                  (35%), capacity fit (30%), time feasibility (25%), and operating window (10%).
                </p>
              )}

              {!matchLoading && !matchError && matchResult && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-stone-100 px-3 py-1 font-semibold text-ink">
                      Evaluated: {matchResult.evaluated_count}
                    </span>
                    <span className="rounded-full bg-forest-50 px-3 py-1 font-semibold text-forest-900">
                      Eligible: {matchResult.eligible_count}
                    </span>
                    <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-900">
                      Excluded: {matchResult.excluded_count}
                    </span>
                    {matchResult.eligible_count > 0 && matchResult.eligible_count < 3 && (
                      <span className="text-ink-muted">
                        Showing only the {matchResult.eligible_count} qualifying recipient
                        {matchResult.eligible_count === 1 ? "" : "s"} — no matches fabricated.
                      </span>
                    )}
                    {matchResult.eligible_count > 3 && (
                      <span className="text-ink-muted">
                        Showing top 3 of {matchResult.eligible_count} eligible recipients.
                      </span>
                    )}
                  </div>

                  {matchResult.matches?.length === 0 ? (
                    <EmptyState
                      icon={Sparkles}
                      title="No eligible recipients right now"
                      description="None of the evaluated organizations currently satisfy all eligibility rules. Review the exclusion reasons below."
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      {matchResult.matches.map((m) => {
                        const alreadyOffered = openOfferedIds.has(m.recipient_id);
                        return (
                          <MatchCard
                            key={m.recipient_id}
                            match={m}
                            weights={matchResult.weights}
                            aiExplanation={explanations[m.recipient_id] || null}
                            aiLoading={explainingId === m.recipient_id}
                            onExplain={canMatch ? handleExplainMatch : undefined}
                            footerAction={
                              canMatch ? (
                                alreadyOffered ? (
                                  <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-forest-50 px-3 py-2 text-xs font-semibold text-forest-900">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-leaf-600" aria-hidden="true" />
                                    Offer Already Sent
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={sendingOffer}
                                    onClick={() => setOfferTarget(m)}
                                    className="btn-primary w-full py-2 text-xs"
                                  >
                                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                    Send Offer
                                  </button>
                                )
                              ) : null
                            }
                          />
                        );
                      })}
                    </div>
                  )}

                  {matchResult.planning_assumptions?.disclaimer && (
                    <p className="rounded-xl border border-border bg-canvas px-4 py-2.5 text-[11px] leading-5 text-ink-subtle">
                      <strong>Planning assumptions:</strong>{" "}
                      {matchResult.planning_assumptions.disclaimer}
                    </p>
                  )}

                  {matchResult.excluded?.length > 0 && (
                    <div className="rounded-xl border border-border bg-canvas">
                      <button
                        type="button"
                        onClick={() => setShowExcluded((prev) => !prev)}
                        aria-expanded={showExcluded}
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-ink hover:bg-stone-100/70"
                      >
                        <span>
                          Why other recipients were excluded ({matchResult.excluded.length})
                        </span>
                        {showExcluded ? (
                          <ChevronUp className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                        )}
                      </button>
                      {showExcluded && (
                        <ul className="divide-y divide-border border-t border-border">
                          {matchResult.excluded.map((ex) => (
                            <li key={ex.recipient_id} className="px-4 py-3 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-ink">
                                  {ex.organization_name}
                                </span>
                                {ex.distance_km !== undefined && (
                                  <span className="tabular-nums text-ink-subtle">
                                    ~{Number(ex.distance_km).toFixed(1)} km
                                  </span>
                                )}
                              </div>
                              <ul className="mt-1 space-y-0.5 text-ink-muted">
                                {ex.reasons.map((r, i) => (
                                  <li key={i}>• {r}</li>
                                ))}
                              </ul>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {canViewOffers && offers.length > 0 && (
            <section className="card p-6 sm:p-8" aria-labelledby="batch-offers-heading">
              <h3 id="batch-offers-heading" className="text-lg font-semibold text-ink">
                Offers History ({offers.length})
              </h3>
              <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-canvas">
                {offers.map((offer) => (
                  <li
                    key={offer.id}
                    className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {offer.recipient_organization_name || "Recipient Organization"}
                        </span>
                        <StatusBadge status={offer.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {offer.match_score !== null && offer.match_score !== undefined
                          ? `Match ${Number(offer.match_score).toFixed(1)}/100`
                          : "Seeded offer"}
                        {offer.distance_km !== null && offer.distance_km !== undefined
                          ? ` · ~${Number(offer.distance_km).toFixed(1)} km`
                          : ""}
                        {offer.decline_reason ? ` · Reason: ${offer.decline_reason}` : ""}
                      </p>
                    </div>
                    <div className="text-xs tabular-nums text-ink-subtle sm:text-right">
                      <p>Sent: {formatLocalDateTime(offer.offered_at)}</p>
                      {offer.responded_at && (
                        <p>Responded: {formatLocalDateTime(offer.responded_at)}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card p-6 sm:p-8" aria-labelledby="batch-events-heading">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h3 id="batch-events-heading" className="text-lg font-semibold text-ink">
                Food Rescue Chain
              </h3>
              <Link to={`/tracking/${batch.id}`} className="text-xs font-semibold text-forest-800 hover:underline">
                Open dedicated tracking view →
              </Link>
            </div>
            <Timeline events={events} batchStatus={batch.status} />
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(offerTarget)}
        title={`Send offer to ${offerTarget?.organization_name || "recipient"}?`}
        description={
          offerTarget
            ? `AnnYojak will re-verify eligibility and expiry server-side before dispatching an offer for ${batch?.quantity} ${batch?.unit} (approx. ${Number(offerTarget.distance_km).toFixed(1)} km, score ${Number(offerTarget.match_score).toFixed(1)}/100).`
            : ""
        }
        confirmLabel={sendingOffer ? "Sending..." : "Send Offer"}
        cancelLabel="Cancel"
        onConfirm={handleConfirmSendOffer}
        onCancel={() => setOfferTarget(null)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this surplus batch?"
        description="Cancelled batches are locked from future edits and offers. This action is logged in the batch event history."
        confirmLabel="Cancel Batch"
        cancelLabel="Keep Active"
        tone="danger"
        onConfirm={() => handleStatusChange("CANCELLED", "Batch cancelled")}
        onCancel={() => setCancelOpen(false)}
      />
    </AppShell>
  );
}
