import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  Inbox,
  LogIn,
  MapPin,
  PackageCheck,
  SlidersHorizontal,
  Truck,
  Warehouse,
  XCircle,
} from "lucide-react";
import { AppShell } from "../components/AppShell";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { StatCard } from "../components/StatCard";
import { StatusBadge } from "../components/StatusBadge";
import { UrgencyBadge } from "../components/UrgencyBadge";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { useLanguage } from "../i18n/useLanguage";
import {
  listRecipientOffers,
  respondToOffer,
  updateMyRecipientProfile,
  updateOfferStatus,
} from "../services/api";
import { CATEGORY_LABELS, ROLES, STORAGE_LABELS, UNIT_OPTIONS } from "../utils/constants";
import { formatLocalDateTime, formatRemainingMinutes } from "../utils/formatters";

const TABS = [
  { to: "/recipient", labelKey: "nav.overview", end: true },
  { to: "/recipient/offers", labelKey: "nav.incomingOffers" },
  { to: "/recipient/profile", labelKey: "nav.capacityHours" },
];

function RecipientProfileForm({ profile, onSaved }) {
  const { showToast } = useToast();
  const [capacityTotal, setCapacityTotal] = useState(String(profile?.capacity_total ?? 100));
  const [capacityAvailable, setCapacityAvailable] = useState(String(profile?.capacity_available ?? 0));
  const [capacityUnit, setCapacityUnit] = useState(profile?.capacity_unit || "meals");
  const [collectionAvailable, setCollectionAvailable] = useState(
    Boolean(profile?.collection_available),
  );
  const [maxDistance, setMaxDistance] = useState(String(profile?.max_collection_distance_km ?? 10));
  const [opOpen, setOpOpen] = useState(profile?.operating_hours?.open || "08:00");
  const [opClose, setOpClose] = useState(profile?.operating_hours?.close || "21:00");
  const [colStart, setColStart] = useState(profile?.collection_window?.start || "08:00");
  const [colEnd, setColEnd] = useState(profile?.collection_window?.end || "20:30");
  const [notes, setNotes] = useState(profile?.notes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setFieldErrors({});
    try {
      await updateMyRecipientProfile({
        capacity_total: Number(capacityTotal),
        capacity_available: Number(capacityAvailable),
        capacity_unit: capacityUnit,
        collection_available: collectionAvailable,
        max_collection_distance_km: Number(maxDistance),
        operating_hours: {
          open: opOpen,
          close: opClose,
          timezone: profile?.operating_hours?.timezone || "Asia/Kolkata",
          days: profile?.operating_hours?.days || [0, 1, 2, 3, 4, 5, 6],
        },
        collection_window: {
          start: colStart,
          end: colEnd,
        },
        notes,
      });
      showToast({
        title: "Profile updated",
        message: "Dynamic matching immediately uses your updated capacity & hours.",
        tone: "success",
      });
      await onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile.");
      setFieldErrors(err?.payload?.fields || {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="card space-y-6 p-6 sm:p-8" noValidate>
      <div className="flex items-start gap-3 border-b border-border pb-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-900">
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-ink">Organization Capacity & Hours</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Changes immediately control whether your organization passes Phase 5 matching filters.
          </p>
        </div>
      </div>

      {error && <ErrorPanel title="Could not save profile" message={error} />}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="cap-total" className="mb-1.5 block text-sm font-medium text-ink">
            Total Capacity *
          </label>
          <input
            id="cap-total"
            type="number"
            min="1"
            step="any"
            value={capacityTotal}
            onChange={(e) => setCapacityTotal(e.target.value)}
            className="input-field"
          />
          {fieldErrors.capacity_total && (
            <p className="mt-1 text-xs text-urgency-red">{fieldErrors.capacity_total}</p>
          )}
        </div>
        <div>
          <label htmlFor="cap-avail" className="mb-1.5 block text-sm font-medium text-ink">
            Available Capacity *
          </label>
          <input
            id="cap-avail"
            type="number"
            min="0"
            step="any"
            value={capacityAvailable}
            onChange={(e) => setCapacityAvailable(e.target.value)}
            className="input-field"
          />
          {fieldErrors.capacity_available && (
            <p className="mt-1 text-xs text-urgency-red">{fieldErrors.capacity_available}</p>
          )}
        </div>
        <div>
          <label htmlFor="cap-unit" className="mb-1.5 block text-sm font-medium text-ink">
            Compatible Unit *
          </label>
          <select
            id="cap-unit"
            value={capacityUnit}
            onChange={(e) => setCapacityUnit(e.target.value)}
            className="input-field"
          >
            {UNIT_OPTIONS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
          {fieldErrors.capacity_unit && (
            <p className="mt-1 text-xs text-urgency-red">{fieldErrors.capacity_unit}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="op-open" className="mb-1.5 block text-xs font-medium text-ink">
            Operating Open (HH:MM)
          </label>
          <input id="op-open" type="time" value={opOpen} onChange={(e) => setOpOpen(e.target.value)} className="input-field" />
        </div>
        <div>
          <label htmlFor="op-close" className="mb-1.5 block text-xs font-medium text-ink">
            Operating Close (HH:MM)
          </label>
          <input id="op-close" type="time" value={opClose} onChange={(e) => setOpClose(e.target.value)} className="input-field" />
        </div>
        <div>
          <label htmlFor="col-start" className="mb-1.5 block text-xs font-medium text-ink">
            Collection Start (HH:MM)
          </label>
          <input id="col-start" type="time" value={colStart} onChange={(e) => setColStart(e.target.value)} className="input-field" />
        </div>
        <div>
          <label htmlFor="col-end" className="mb-1.5 block text-xs font-medium text-ink">
            Collection End (HH:MM)
          </label>
          <input id="col-end" type="time" value={colEnd} onChange={(e) => setColEnd(e.target.value)} className="input-field" />
        </div>
      </div>
      {(fieldErrors.operating_hours || fieldErrors.collection_window) && (
        <p className="text-xs text-urgency-red">
          {fieldErrors.operating_hours || fieldErrors.collection_window}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="max-dist" className="mb-1.5 block text-sm font-medium text-ink">
            Max Collection Distance (km)
          </label>
          <input
            id="max-dist"
            type="number"
            min="0.5"
            max="100"
            step="0.5"
            value={maxDistance}
            onChange={(e) => setMaxDistance(e.target.value)}
            className="input-field"
          />
          {fieldErrors.max_collection_distance_km && (
            <p className="mt-1 text-xs text-urgency-red">{fieldErrors.max_collection_distance_km}</p>
          )}
        </div>
        <div className="flex items-end">
          <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-canvas px-4 py-3 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={collectionAvailable}
              onChange={(e) => setCollectionAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-forest-900 focus:ring-leaf-600"
            />
            Collection pickup currently available
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="rec-notes" className="mb-1.5 block text-sm font-medium text-ink">
          Notes (optional)
        </label>
        <textarea
          id="rec-notes"
          rows={2}
          maxLength={400}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="input-field"
        />
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving..." : "Save Capacity & Hours"}
        </button>
      </div>
    </form>
  );
}

function OfferCard({ offer, busy, onAccept, onDecline, onCollect, onDeliver }) {
  const b = offer.batch;
  const expired = Boolean(b?.is_expired || offer.status === "EXPIRED");

  return (
    <article className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-ink">
              {b?.food_name || "Food Batch"}
            </h3>
            <StatusBadge status={offer.status} />
            {b?.urgency_level && (
              <UrgencyBadge level={b.urgency_level} score={b.urgency_score} />
            )}
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {b ? `${CATEGORY_LABELS[b.category] || b.category} · ${b.quantity} ${b.unit}` : "—"}
            {b?.donor_organization_name ? ` · ${b.donor_organization_name}` : ""}
            {offer.distance_km !== null && offer.distance_km !== undefined
              ? ` · ~${Number(offer.distance_km).toFixed(1)} km`
              : ""}
          </p>
        </div>
        {offer.match_score !== null && offer.match_score !== undefined && (
          <div className="rounded-xl bg-forest-50 px-3 py-1 text-center ring-1 ring-inset ring-forest-700/15">
            <p className="text-sm font-bold tabular-nums text-forest-900">
              {Number(offer.match_score).toFixed(1)}
            </p>
            <p className="text-[10px] font-semibold uppercase text-forest-800">Match</p>
          </div>
        )}
      </div>

      {b && (
        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas p-3.5 text-xs sm:grid-cols-3">
          <div>
            <dt className="flex items-center gap-1 text-ink-subtle">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Safe Until
            </dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-ink">
              {formatLocalDateTime(b.safe_until)}{" "}
              <span className={expired ? "text-urgency-red" : "text-forest-800"}>
                ({formatRemainingMinutes(b.remaining_minutes)})
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-ink-subtle">Storage</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {STORAGE_LABELS[b.storage_condition] || b.storage_condition}
              {b.storage_temperature_c !== null && b.storage_temperature_c !== undefined
                ? ` (${b.storage_temperature_c}°C)`
                : ""}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-ink-subtle">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Pickup Area
            </dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {b.pickup_location?.address_label || "—"}
            </dd>
          </div>
        </dl>
      )}

      {offer.decline_reason && (
        <p className="text-xs text-ink-muted">Decline reason: {offer.decline_reason}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="text-xs text-ink-subtle">
          {b && (
            <Link to={`/tracking/${b.id}`} className="font-semibold text-forest-800 hover:underline">
              View rescue timeline →
            </Link>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {offer.status === "OFFERED" && !expired && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecline(offer)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Decline
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onAccept(offer)}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Accept Offer
              </button>
            </>
          )}
          {offer.status === "ACCEPTED" && !expired && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onCollect(offer)}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark Collected
            </button>
          )}
          {offer.status === "COLLECTED" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onDeliver(offer)}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark Delivered
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function RecipientDashboardPage({ section = "overview" }) {
  const { isAuthenticated, authLoading, session, refreshSession } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [declineReason, setDeclineReason] = useState("");

  const canAccessOffers = session?.role === ROLES.RECIPIENT || session?.role === ROLES.ADMIN;

  const loadOffers = useCallback(async () => {
    if (!isAuthenticated || !canAccessOffers) return;
    setLoading(true);
    setError("");
    try {
      const data = await listRecipientOffers();
      setOffers(data.offers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load incoming offers.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, canAccessOffers]);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  const stats = useMemo(() => {
    const open = offers.filter((o) => o.status === "OFFERED").length;
    const urgent = offers.filter(
      (o) =>
        o.status === "OFFERED" &&
        !o.batch?.is_expired &&
        ["HIGH", "CRITICAL"].includes(o.batch?.urgency_level),
    ).length;
    const delivered = offers.filter((o) => o.status === "DELIVERED").length;
    return { open, urgent, delivered };
  }, [offers]);

  const executePendingAction = async () => {
    if (!pendingAction) return;
    const { type, offer } = pendingAction;
    setActionBusy(true);
    try {
      if (type === "ACCEPT") {
        await respondToOffer(offer.id, "ACCEPT");
        showToast({ title: "Offer accepted", message: "Capacity reserved. Proceed to collection.", tone: "success" });
        await refreshSession();
      } else if (type === "DECLINE") {
        await respondToOffer(offer.id, "DECLINE", declineReason.trim());
        showToast({ title: "Offer declined", message: "Batch reopened for other eligible NGOs.", tone: "info" });
      } else if (type === "COLLECT") {
        await updateOfferStatus(offer.id, "COLLECTED");
        showToast({ title: "Marked collected", message: "Pickup timestamp recorded in rescue chain.", tone: "success" });
      } else if (type === "DELIVER") {
        await updateOfferStatus(offer.id, "DELIVERED");
        showToast({ title: "Marked delivered", message: "Rescue journey completed.", tone: "success" });
      }
      setPendingAction(null);
      setDeclineReason("");
      await loadOffers();
    } catch (err) {
      showToast({
        title: "Action failed",
        message: err instanceof Error ? err.message : "Offer action could not be completed.",
        tone: "error",
      });
      setPendingAction(null);
      await loadOffers();
    } finally {
      setActionBusy(false);
    }
  };

  const titleMap = {
    overview: t("pages.recipientTitle"),
    offers: t("pages.recipientOffersTitle"),
    profile: t("pages.recipientProfileTitle"),
  };

  const profile = session?.recipient_profile;

  return (
    <AppShell
      title={titleMap[section] || t("pages.recipientTitle")}
      subtitle={t("pages.recipientSubtitle")}
      defaultRole={ROLES.RECIPIENT}
    >
      <div
        role="tablist"
        aria-label="Recipient workspace views"
        className="flex gap-2 overflow-x-auto border-b border-border pb-px"
      >
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            role="tab"
            className={({ isActive }) =>
              `shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? "border-forest-900 text-forest-900"
                  : "border-transparent text-ink-muted hover:border-stone-300 hover:text-ink"
              }`
            }
          >
            {t(tab.labelKey)}
          </NavLink>
        ))}
      </div>

      {authLoading ? (
        <LoadingSkeleton variant="stats" />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={LogIn}
          title="Sign in as a Recipient Organization"
          description="Authenticate to inspect incoming surplus food offers, confirm pickup/delivery, and update your capacity & hours."
          action={
            <Link to={`/login?role=${ROLES.RECIPIENT}`} className="btn-primary text-sm">
              Sign In as Recipient
            </Link>
          }
        />
      ) : !canAccessOffers ? (
        <ErrorPanel
          title="Recipient or Admin access required"
          message="Donor accounts manage batches from the Donor Dashboard."
        />
      ) : (
        <>
          {section === "overview" && (
            <div className="space-y-6">
              <section aria-label="Recipient summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Open Offers" value={stats.open} hint="Awaiting accept or decline" icon={Inbox} tone="default" />
                <StatCard label="Urgent Offers" value={stats.urgent} hint="High / Critical priority windows" icon={Clock} tone="amber" />
                <StatCard
                  label="Available Capacity"
                  value={
                    profile
                      ? `${profile.capacity_available} ${profile.capacity_unit}`
                      : "Admin View"
                  }
                  hint={
                    profile
                      ? `of ${profile.capacity_total} ${profile.capacity_unit} total`
                      : "Switch to Recipient role to edit"
                  }
                  icon={Warehouse}
                  tone="leaf"
                />
                <StatCard label="Completed Deliveries" value={stats.delivered} hint="Confirmed DELIVERED rescues" icon={CheckCircle2} tone="neutral" />
              </section>

              {loading ? (
                <LoadingSkeleton rows={3} />
              ) : error ? (
                <ErrorPanel title="Unable to load offers" message={error} onRetry={loadOffers} />
              ) : offers.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="No offers assigned yet"
                  description="When donors match a surplus batch with your organization and dispatch an offer, it appears here sorted by urgency."
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-ink">Active & Recent Offers</h2>
                    <Link to="/recipient/offers" className="text-sm font-medium text-forest-800 hover:underline">
                      View all →
                    </Link>
                  </div>
                  {offers.slice(0, 3).map((offer) => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      busy={actionBusy}
                      onAccept={(o) => setPendingAction({ type: "ACCEPT", offer: o })}
                      onDecline={(o) => {
                        setDeclineReason("");
                        setPendingAction({ type: "DECLINE", offer: o });
                      }}
                      onCollect={(o) => setPendingAction({ type: "COLLECT", offer: o })}
                      onDeliver={(o) => setPendingAction({ type: "DELIVER", offer: o })}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {section === "offers" && (
            <div className="space-y-4">
              {loading ? (
                <LoadingSkeleton rows={4} />
              ) : error ? (
                <ErrorPanel title="Unable to load offers" message={error} onRetry={loadOffers} />
              ) : offers.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="Your offer queue is empty"
                  description="No offers are currently assigned to this view. Check back after donors run matching."
                />
              ) : (
                offers.map((offer) => (
                  <OfferCard
                    key={offer.id}
                    offer={offer}
                    busy={actionBusy}
                    onAccept={(o) => setPendingAction({ type: "ACCEPT", offer: o })}
                    onDecline={(o) => {
                      setDeclineReason("");
                      setPendingAction({ type: "DECLINE", offer: o });
                    }}
                    onCollect={(o) => setPendingAction({ type: "COLLECT", offer: o })}
                    onDeliver={(o) => setPendingAction({ type: "DELIVER", offer: o })}
                  />
                ))
              )}
            </div>
          )}

          {section === "profile" &&
            (session?.role === ROLES.RECIPIENT && profile ? (
              <RecipientProfileForm key={profile.updated_at || "rec-profile"} profile={profile} onSaved={refreshSession} />
            ) : (
              <EmptyState
                icon={SlidersHorizontal}
                title="Recipient profile editing is restricted to Recipient accounts"
                description="Sign in with a Recipient organization account (or switch to Recipient Demo in dev mode) to edit capacity and operating hours."
              />
            ))}
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction && pendingAction.type !== "DECLINE")}
        title={
          pendingAction?.type === "ACCEPT"
            ? "Accept this surplus offer?"
            : pendingAction?.type === "COLLECT"
              ? "Confirm food collection?"
              : "Confirm final delivery?"
        }
        description={
          pendingAction?.type === "ACCEPT"
            ? `Reserves ${pendingAction.offer.batch?.quantity} ${pendingAction.offer.batch?.unit} from your available capacity and locks out competing open offers.`
            : pendingAction?.type === "COLLECT"
              ? "Records a confirmed BATCH_COLLECTED event with your organization and current UTC timestamp."
              : "Records a confirmed BATCH_DELIVERED event and completes the rescue chain."
        }
        confirmLabel={
          actionBusy
            ? "Updating..."
            : pendingAction?.type === "ACCEPT"
              ? "Accept Offer"
              : pendingAction?.type === "COLLECT"
                ? "Mark Collected"
                : "Mark Delivered"
        }
        onConfirm={executePendingAction}
        onCancel={() => setPendingAction(null)}
      />

      {pendingAction?.type === "DECLINE" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[2px]"
          role="presentation"
          onClick={() => setPendingAction(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="decline-title"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="decline-title" className="text-lg font-semibold text-ink">
              Decline offer?
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              The batch will reopen to other eligible organizations if no other offers remain open.
            </p>
            <label htmlFor="decline-reason" className="mt-4 block text-xs font-medium text-ink">
              Reason (optional)
            </label>
            <textarea
              id="decline-reason"
              rows={2}
              maxLength={300}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="e.g. Pickup vehicle unavailable this evening"
              className="input-field mt-1"
            />
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setPendingAction(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="button" disabled={actionBusy} onClick={executePendingAction} className="btn-danger">
                {actionBusy ? "Declining..." : "Decline Offer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
