import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Lock, LogIn, MapPin, Package, RefreshCw } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { DemoBanner } from "../components/DemoBanner";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { StatusBadge } from "../components/StatusBadge";
import { UrgencyBadge } from "../components/UrgencyBadge";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../i18n/useLanguage";
import { MapLegend } from "../features/map/MapLegend";
import { MapPanel } from "../features/map/MapPanel";
import { getActiveMapData } from "../services/api";
import { CATEGORY_LABELS, CATEGORY_OPTIONS, ROLES, UNIT_OPTIONS } from "../utils/constants";
import { formatLocalDateTime, formatRemainingMinutes } from "../utils/formatters";
import { URGENCY_LEVEL_OPTIONS } from "../utils/urgency";

const MAP_URGENCY_OPTIONS = URGENCY_LEVEL_OPTIONS.filter((u) => u.value !== "EXPIRED");

export function MapPage() {
  const { isAuthenticated, authLoading } = useAuth();
  const { t } = useLanguage();
  const [mapData, setMapData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState("");
  const [unitFilter, setUnitFilter] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("");

  const [showDonors, setShowDonors] = useState(true);
  const [showRecipients, setShowRecipients] = useState(true);
  const [showBatches, setShowBatches] = useState(true);

  const loadMap = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    try {
      const data = await getActiveMapData({
        category: categoryFilter,
        unit: unitFilter,
        urgency: urgencyFilter,
      });
      setMapData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load active rescue map data.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, categoryFilter, unitFilter, urgencyFilter]);

  useEffect(() => {
    loadMap();
  }, [loadMap]);

  const donors = showDonors ? mapData?.donors || [] : [];
  const recipients = showRecipients ? mapData?.recipients || [] : [];
  const batches = showBatches ? mapData?.active_batches || [] : [];

  return (
    <AppShell
      title={t("pages.mapTitle")}
      subtitle={t("pages.mapSubtitle")}
      defaultRole={ROLES.ADMIN}
      actions={
        isAuthenticated ? (
          <button
            type="button"
            disabled={loading}
            onClick={loadMap}
            className="btn-secondary text-xs sm:text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span className="hidden sm:inline">{t("common.refresh")}</span>
          </button>
        ) : null
      }
    >
      {authLoading ? (
        <LoadingSkeleton rows={4} />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={LogIn}
          title="Sign in to view the Live Rescue Map"
          description="Active surplus locations and partner NGOs are restricted to authenticated AnnYojak accounts."
          action={
            <Link to="/login" className="btn-primary text-sm">
              Sign In
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {mapData?.contains_demo_data && (
            <DemoBanner message="Map displays fictional Pune demo organizations and batches. Expired batches and private phone/email details are excluded by the backend." />
          )}

          <section className="card p-4" aria-label="Map filters and layers">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-ink">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showDonors}
                    onChange={(e) => setShowDonors(e.target.checked)}
                    className="rounded border-stone-300 text-forest-900"
                  />
                  Donors ({mapData?.counts?.donors ?? 0})
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showRecipients}
                    onChange={(e) => setShowRecipients(e.target.checked)}
                    className="rounded border-stone-300 text-leaf-600"
                  />
                  Recipients ({mapData?.counts?.recipients ?? 0})
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showBatches}
                    onChange={(e) => setShowBatches(e.target.checked)}
                    className="rounded border-stone-300 text-urgency-amber"
                  />
                  Active Batches ({mapData?.counts?.active_batches ?? 0})
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter batches by category"
                  className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
                >
                  <option value="">All categories</option>
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <select
                  value={unitFilter}
                  onChange={(e) => setUnitFilter(e.target.value)}
                  aria-label="Filter by unit"
                  className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
                >
                  <option value="">All units</option>
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
                <select
                  value={urgencyFilter}
                  onChange={(e) => setUrgencyFilter(e.target.value)}
                  aria-label="Filter batches by urgency"
                  className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
                >
                  <option value="">All urgencies</option>
                  {MAP_URGENCY_OPTIONS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {error && <ErrorPanel title="Unable to load map data" message={error} onRetry={loadMap} />}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              {loading && !mapData ? (
                <LoadingSkeleton rows={6} />
              ) : (
                <MapPanel
                  donors={donors}
                  recipients={recipients}
                  batches={batches}
                  onSelectItem={setSelected}
                />
              )}
              <p className="text-[11px] leading-5 text-ink-subtle">
                {mapData?.disclaimer ||
                  "Markers reflect straight-line coordinates only — no live routing or guaranteed ETA."}
              </p>
            </div>

            <aside className="space-y-4 lg:col-span-4">
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-ink">Selected Marker</h3>
                {!selected ? (
                  <p className="mt-2 text-xs leading-5 text-ink-muted">
                    Click any Donor (<strong>D</strong>), Recipient NGO (<strong>N</strong>), or
                    Active Batch (<strong>B</strong>) marker on the map to inspect details.
                  </p>
                ) : selected.type === "donor" ? (
                  <div className="mt-3 space-y-1.5 text-xs">
                    <span className="inline-flex rounded-md bg-forest-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      Donor
                    </span>
                    <p className="text-sm font-semibold text-ink">{selected.data.organization_name}</p>
                    <p className="flex items-center gap-1 text-ink-muted">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {selected.data.address_label}
                    </p>
                    <p className="text-ink-subtle">
                      {selected.data.has_active_batch
                        ? "Has active surplus listing(s)."
                        : "No active surplus batches right now."}
                    </p>
                  </div>
                ) : selected.type === "recipient" ? (
                  <div className="mt-3 space-y-2 text-xs">
                    <span className="inline-flex rounded-md bg-leaf-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      Recipient NGO
                    </span>
                    <p className="text-sm font-semibold text-ink">{selected.data.organization_name}</p>
                    <p className="flex items-center gap-1 text-ink-muted">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {selected.data.address_label}
                    </p>
                    <dl className="grid grid-cols-2 gap-2 rounded-lg bg-canvas p-2.5">
                      <div>
                        <dt className="text-ink-subtle">Available</dt>
                        <dd className="font-semibold text-ink">
                          {selected.data.capacity_available ?? "—"} {selected.data.capacity_unit || ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-subtle">Pickup</dt>
                        <dd className="font-semibold text-ink">
                          {selected.data.collection_available ? "Available" : "Unavailable"}
                        </dd>
                      </div>
                    </dl>
                    <p className="text-ink-subtle">
                      Max distance: {selected.data.max_collection_distance_km ?? "—"} km
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-urgency-amber px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        <Package className="h-3 w-3" aria-hidden="true" />
                        Batch
                      </span>
                      <StatusBadge status={selected.data.status} />
                      {selected.data.urgency_level && (
                        <UrgencyBadge
                          level={selected.data.urgency_level}
                          score={selected.data.urgency_score}
                        />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-ink">{selected.data.food_name}</p>
                    <p className="text-ink-muted">
                      {CATEGORY_LABELS[selected.data.category] || selected.data.category} ·{" "}
                      {selected.data.quantity} {selected.data.unit}
                    </p>
                    <p className="flex items-center gap-1 text-ink-muted">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatLocalDateTime(selected.data.safe_until)} (
                      {formatRemainingMinutes(selected.data.remaining_minutes)})
                    </p>
                    <Link
                      to={`/donor/batches/${selected.data.id}`}
                      className="inline-block pt-1 font-semibold text-forest-800 hover:underline"
                    >
                      Inspect batch details →
                    </Link>
                  </div>
                )}
              </div>

              <MapLegend />

              <div className="card border-forest-700/20 bg-forest-50/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-forest-950">
                  <Lock className="h-4 w-4 text-forest-800" aria-hidden="true" />
                  <span>Privacy-Safe Coordinates</span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-forest-950/85">
                  Personal phone numbers, emails, and credentials are never sent by{" "}
                  <code>GET /api/map/active</code>.
                </p>
              </div>
            </aside>
          </div>
        </div>
      )}
    </AppShell>
  );
}
