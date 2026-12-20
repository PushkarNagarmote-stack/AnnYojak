import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  Info,
  LogIn,
  Package,
  PlusCircle,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import { AppShell } from "../components/AppShell";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { StatCard } from "../components/StatCard";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../i18n/useLanguage";
import { BatchTable } from "../features/donor/BatchTable";
import { listBatches } from "../services/api";
import { CATEGORY_OPTIONS, ROLES, UNIT_OPTIONS } from "../utils/constants";
import { URGENCY_LEVEL_OPTIONS } from "../utils/urgency";

const STATUS_FILTER_OPTIONS = [
  "DRAFT",
  "AVAILABLE",
  "OFFERED",
  "ACCEPTED",
  "COLLECTED",
  "DELIVERED",
  "CANCELLED",
  "EXPIRED",
];

export function DonorDashboardPage() {
  const { isAuthenticated, authLoading, session } = useAuth();
  const { t } = useLanguage();
  const [batches, setBatches] = useState([]);
  const [allBatchesForStats, setAllBatchesForStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [unitFilter, setUnitFilter] = useState("");
  const [sortMode, setSortMode] = useState("safe_until");

  const hasFilters = Boolean(
    search || statusFilter || urgencyFilter || categoryFilter || unitFilter || sortMode !== "safe_until",
  );

  const loadBatches = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    try {
      const [allData, filteredData] = await Promise.all([
        listBatches({}),
        hasFilters
          ? listBatches({
              search,
              status: statusFilter,
              urgency: urgencyFilter,
              category: categoryFilter,
              unit: unitFilter,
              sort: sortMode,
            })
          : Promise.resolve(null),
      ]);
      setAllBatchesForStats(allData.batches || []);
      setBatches(filteredData ? filteredData.batches || [] : allData.batches || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load surplus food batches.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, hasFilters, search, statusFilter, urgencyFilter, categoryFilter, unitFilter, sortMode]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const stats = useMemo(() => {
    const active = allBatchesForStats.filter((b) =>
      ["AVAILABLE", "OFFERED", "ACCEPTED", "COLLECTED"].includes(b.status),
    ).length;
    const urgent = allBatchesForStats.filter(
      (b) =>
        !b.is_expired &&
        ["AVAILABLE", "OFFERED", "ACCEPTED", "COLLECTED"].includes(b.status) &&
        ["HIGH", "CRITICAL"].includes(b.urgency_level),
    ).length;
    const delivered = allBatchesForStats.filter((b) => b.status === "DELIVERED").length;
    const expired = allBatchesForStats.filter((b) => b.status === "EXPIRED").length;
    return { active, urgent, delivered, expired };
  }, [allBatchesForStats]);

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setUrgencyFilter("");
    setCategoryFilter("");
    setUnitFilter("");
    setSortMode("safe_until");
  };

  const canCreate = session?.role === ROLES.DONOR || session?.role === ROLES.ADMIN;

  return (
    <AppShell
      title={t("pages.donorTitle")}
      subtitle={t("pages.donorSubtitle")}
      defaultRole={ROLES.DONOR}
      actions={
        isAuthenticated && canCreate ? (
          <Link to="/donor/batches/new" className="btn-primary text-xs sm:text-sm">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t("nav.newBatch")}</span>
            <span className="sm:hidden">{t("nav.newBatchShort")}</span>
          </Link>
        ) : null
      }
    >
      {authLoading ? (
        <LoadingSkeleton variant="stats" />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={LogIn}
          title="Sign in to view and manage surplus batches"
          description="Authenticate with your donor account (or use a dev/demo quick-entry account when DEMO_MODE is enabled) to list real batches from MongoDB."
          action={
            <Link to={`/login?role=${ROLES.DONOR}`} className="btn-primary text-sm">
              Sign In as Donor
            </Link>
          }
        />
      ) : (
        <>
          <section aria-label="Donor summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Active Batches"
              value={stats.active}
              hint="Available, offered, accepted, or collected"
              icon={Package}
              tone="default"
            />
            <StatCard
              label="Urgent Batches"
              value={stats.urgent}
              hint="Active batches scored High or Critical"
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label="Delivered"
              value={stats.delivered}
              hint="Completed rescue journeys"
              icon={Truck}
              tone="leaf"
            />
            <StatCard
              label="Expired"
              value={stats.expired}
              hint="Locked from offers & matching"
              icon={XCircle}
              tone="red"
            />
          </section>

          <div className="flex items-start gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs text-ink-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-800" aria-hidden="true" />
            <p>{t("common.urgencyDisclaimer")}</p>
          </div>

          <section className="card p-4 sm:p-5" aria-label="Batch filters">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative lg:col-span-2">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by food name..."
                  aria-label="Search batches by food name"
                  className="input-field pl-9"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="input-field"
              >
                <option value="">All statuses</option>
                {STATUS_FILTER_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                aria-label="Filter by urgency level"
                className="input-field"
              >
                <option value="">All urgencies</option>
                {URGENCY_LEVEL_OPTIONS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="input-field"
              >
                <option value="">All categories</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <select
                  value={unitFilter}
                  onChange={(e) => setUnitFilter(e.target.value)}
                  aria-label="Filter by unit"
                  className="input-field"
                >
                  <option value="">All units</option>
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div className="flex items-center gap-2">
                <label htmlFor="sort-mode" className="text-xs font-medium text-ink-subtle">
                  Sort by:
                </label>
                <select
                  id="sort-mode"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value)}
                  className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink focus:border-leaf-600 focus:outline-none"
                >
                  <option value="safe_until">Soonest Deadline</option>
                  <option value="urgency_desc">Highest Urgency First</option>
                </select>
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </section>

          <section className="space-y-3" aria-labelledby="donor-batches-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="donor-batches-heading" className="text-lg font-semibold text-ink">
                Surplus Food Batches{" "}
                <span className="text-sm font-normal text-ink-subtle">({batches.length})</span>
              </h2>
              {session?.is_demo && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-inset ring-amber-600/20">
                  <CheckCircle2 className="h-3 w-3 text-urgency-amber" aria-hidden="true" />
                  Demo Dataset
                </span>
              )}
            </div>

            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : error ? (
              <ErrorPanel title="Unable to load batches" message={error} onRetry={loadBatches} />
            ) : batches.length === 0 ? (
              <EmptyState
                icon={Package}
                title={hasFilters ? "No batches match these filters" : "No surplus batches yet"}
                description={
                  hasFilters
                    ? "Try clearing your search or urgency/category/status filters to see all batches."
                    : "Create your first perishable surplus food listing so AnnYojak can calculate its urgency and match it with eligible recipients."
                }
                action={
                  hasFilters ? (
                    <button type="button" onClick={resetFilters} className="btn-secondary text-sm">
                      Reset Filters
                    </button>
                  ) : canCreate ? (
                    <Link to="/donor/batches/new" className="btn-primary text-sm">
                      <PlusCircle className="h-4 w-4" aria-hidden="true" />
                      Create First Batch
                    </Link>
                  ) : null
                }
              />
            ) : (
              <BatchTable batches={batches} showEdit={canCreate} />
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}
