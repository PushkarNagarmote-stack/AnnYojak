import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  LogIn,
  Package,
  RefreshCw,
  Server,
  ShieldBan,
  ShieldCheck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "../components/AppShell";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DemoBanner } from "../components/DemoBanner";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { StatCard } from "../components/StatCard";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { useLanguage } from "../i18n/useLanguage";
import {
  downloadAdminCsv,
  getAdminSummary,
  getHealthStatus,
  updateAdminUserStatus,
} from "../services/api";
import { ROLES } from "../utils/constants";
import { formatLocalDateTime } from "../utils/formatters";

const URGENCY_COLORS = {
  LOW: "#16a34a",
  MEDIUM: "#d97706",
  HIGH: "#ea580c",
  CRITICAL: "#b91c1c",
  EXPIRED: "#7f1d1d",
};

const EXPORT_BUTTONS = [
  { dataset: "batches", label: "Batches CSV" },
  { dataset: "recipients", label: "Recipients CSV" },
  { dataset: "events", label: "Rescue Events CSV" },
];

export function AdminDashboardPage() {
  const { isAuthenticated, authLoading, session } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const [diag, setDiag] = useState({ loading: true, data: null, error: null });
  const [summary, setSummary] = useState({ loading: false, data: null, error: null });
  const [exporting, setExporting] = useState("");
  const [statusBusyId, setStatusBusyId] = useState("");
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const isAdmin = session?.role === ROLES.ADMIN;

  const loadAll = useCallback(async () => {
    setDiag((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const h = await getHealthStatus();
      setDiag({ loading: false, data: h, error: null });
    } catch (err) {
      setDiag({
        loading: false,
        data: null,
        error: err instanceof Error ? err.message : "Unable to reach the AnnYojak API.",
      });
    }

    if (isAuthenticated && isAdmin) {
      setSummary((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const s = await getAdminSummary();
        setSummary({ loading: false, data: s, error: null });
      } catch (err) {
        setSummary({
          loading: false,
          data: null,
          error: err instanceof Error ? err.message : "Unable to load admin summary.",
        });
      }
    }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleExport = async (dataset) => {
    setExporting(dataset);
    try {
      const filename = await downloadAdminCsv(dataset);
      showToast({
        title: "CSV exported",
        message: `Downloaded ${filename} (formula-safe, privacy-filtered).`,
        tone: "success",
      });
    } catch (err) {
      showToast({
        title: "Export failed",
        message: err instanceof Error ? err.message : "Unable to export CSV.",
        tone: "error",
      });
    } finally {
      setExporting("");
    }
  };

  const applyOrgStatus = async (org, nextActive) => {
    setStatusBusyId(org.id);
    try {
      await updateAdminUserStatus(org.id, nextActive);
      showToast({
        title: nextActive ? "Organization activated" : "Organization deactivated",
        message: nextActive
          ? `${org.organization_name} can now sign in and participate.`
          : `${org.organization_name} is now blocked from login, matching, and map views.`,
        tone: nextActive ? "success" : "info",
      });
      await loadAll();
    } catch (err) {
      showToast({
        title: "Status update failed",
        message: err instanceof Error ? err.message : "Could not update account status.",
        tone: "error",
      });
    } finally {
      setStatusBusyId("");
      setDeactivateTarget(null);
    }
  };

  const counts = summary.data?.batch_counts;
  const orgs = summary.data?.organizations;
  const delivered = summary.data?.delivered_quantity_by_unit;
  const donorOrgs = summary.data?.donor_organizations || [];

  return (
    <AppShell
      title={t("pages.adminTitle")}
      subtitle={t("pages.adminSubtitle")}
      defaultRole={ROLES.ADMIN}
      actions={
        <button
          type="button"
          onClick={loadAll}
          disabled={diag.loading || summary.loading}
          className="btn-secondary text-xs sm:text-sm"
        >
          <RefreshCw
            className={`h-4 w-4 ${diag.loading || summary.loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">{t("common.refresh")}</span>
        </button>
      }
    >
      {authLoading ? (
        <LoadingSkeleton variant="stats" />
      ) : !isAuthenticated || !isAdmin ? (
        <EmptyState
          icon={LogIn}
          title="Admin sign-in required for platform aggregates"
          description="Live summary metrics, CSV exports, organization controls, and audit events are restricted to ADMIN accounts."
          action={
            <Link to={`/login?role=${ROLES.ADMIN}`} className="btn-primary text-sm">
              Sign In as Admin
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {summary.data?.contains_demo_data && (
            <DemoBanner message="Aggregates and charts reflect seeded fictional Pune demo records stored in MongoDB alongside any newly registered accounts or batches." />
          )}

          {summary.error && (
            <ErrorPanel title="Could not load admin metrics" message={summary.error} onRetry={loadAll} />
          )}

          {summary.loading && !summary.data ? (
            <LoadingSkeleton variant="stats" />
          ) : (
            counts && (
              <>
                <section aria-label="Admin summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Active Batches"
                    value={counts.active}
                    hint={`${counts.total} total batches (${counts.draft} draft)`}
                    icon={Package}
                    tone="default"
                  />
                  <StatCard
                    label="Urgent Batches"
                    value={counts.urgent}
                    hint="Active batches scored High or Critical"
                    icon={Clock}
                    tone="amber"
                  />
                  <StatCard
                    label="Expired Batches"
                    value={counts.expired}
                    hint="Locked from offers & matching"
                    icon={AlertTriangle}
                    tone="red"
                  />
                  <StatCard
                    label="Delivered Batches"
                    value={counts.delivered}
                    hint={
                      delivered
                        ? `${delivered.meals} meals · ${delivered.kg} kg · ${delivered.packs} packs`
                        : "Completed rescues"
                    }
                    icon={CheckCircle2}
                    tone="leaf"
                  />
                </section>

                <section className="card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5" aria-label="Impact CSV exports">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Export Impact Reports (CSV)</h2>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      UTF-8 downloads with spreadsheet formula neutralization and private contact fields removed.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {EXPORT_BUTTONS.map((btn) => (
                      <button
                        key={btn.dataset}
                        type="button"
                        disabled={Boolean(exporting)}
                        onClick={() => handleExport(btn.dataset)}
                        className="btn-secondary px-3 py-2 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {exporting === btn.dataset ? "Exporting..." : btn.label}
                      </button>
                    ))}
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <section className="card p-5 sm:p-6">
                    <h2 className="text-base font-semibold text-ink">Batches by Status</h2>
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      Live MongoDB distribution after expiry refresh
                    </p>
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={summary.data.by_status} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e0" />
                          <XAxis dataKey="status" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={48} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#14532d" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  <section className="card p-5 sm:p-6">
                    <h2 className="text-base font-semibold text-ink">Batches by Urgency</h2>
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      Deterministic priority indicator (not food-safety certification)
                    </p>
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={summary.data.by_urgency} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e0" />
                          <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                            {summary.data.by_urgency.map((entry) => (
                              <Cell key={entry.level} fill={URGENCY_COLORS[entry.level] || "#16a34a"} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </section>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <section className="card overflow-hidden lg:col-span-7">
                    <div className="border-b border-border px-5 py-4">
                      <h2 className="text-base font-semibold text-ink">
                        Recipient Capacity & Access ({orgs?.active_recipients ?? 0}/{orgs?.total_recipients ?? 0} active)
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        {orgs?.collection_available_recipients ?? 0} active NGOs currently accepting pickups
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-border text-left text-xs">
                        <thead className="bg-canvas uppercase tracking-wider text-ink-subtle">
                          <tr>
                            <th className="px-4 py-3">Organization</th>
                            <th className="px-3 py-3">Capacity</th>
                            <th className="px-3 py-3">Max km</th>
                            <th className="px-3 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Control</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {summary.data.recipient_capacity.map((rec) => {
                            const busy = statusBusyId === rec.id;
                            return (
                              <tr key={rec.id} className="hover:bg-canvas/70">
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-ink">{rec.organization_name}</p>
                                  <p className="text-ink-subtle">{rec.address_label}</p>
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink">
                                  {rec.capacity_available ?? "—"} / {rec.capacity_total ?? "—"}{" "}
                                  {rec.capacity_unit || ""}
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-muted">
                                  {rec.max_collection_distance_km ?? "—"} km
                                </td>
                                <td className="whitespace-nowrap px-3 py-3">
                                  <span
                                    className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                                      !rec.is_active
                                        ? "bg-stone-200 text-stone-700"
                                        : rec.collection_available
                                          ? "bg-forest-50 text-forest-900"
                                          : "bg-amber-50 text-amber-900"
                                    }`}
                                  >
                                    {!rec.is_active
                                      ? "Inactive"
                                      : rec.collection_available
                                        ? "Pickup Ready"
                                        : "Pickup Off"}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-right">
                                  {rec.is_active ? (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => setDeactivateTarget(rec)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-urgency-red hover:bg-red-50 disabled:opacity-60"
                                    >
                                      <ShieldBan className="h-3 w-3" aria-hidden="true" />
                                      {busy ? "..." : "Deactivate"}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => applyOrgStatus(rec, true)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-forest-700/25 bg-forest-50 px-2.5 py-1 text-[11px] font-semibold text-forest-900 hover:bg-forest-100 disabled:opacity-60"
                                    >
                                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                      {busy ? "..." : "Activate"}
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="card overflow-hidden lg:col-span-5">
                    <div className="border-b border-border px-5 py-4">
                      <h2 className="text-base font-semibold text-ink">Recent Rescue Events</h2>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        Latest {summary.data.recent_events.length} timestamped lifecycle events
                      </p>
                    </div>
                    <ul className="divide-y divide-border">
                      {summary.data.recent_events.map((evt) => (
                        <li key={evt.id} className="px-5 py-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold uppercase tracking-wider text-forest-800">
                              {evt.event_type}
                            </span>
                            <time className="tabular-nums text-ink-subtle">
                              {formatLocalDateTime(evt.occurred_at)}
                            </time>
                          </div>
                          {evt.food_name && (
                            <p className="mt-0.5 font-semibold text-ink">{evt.food_name}</p>
                          )}
                          <p className="mt-0.5 text-ink-muted">{evt.notes}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                {donorOrgs.length > 0 && (
                  <section className="card overflow-hidden">
                    <div className="border-b border-border px-5 py-4">
                      <h2 className="text-base font-semibold text-ink">
                        Donor Organizations ({orgs?.active_donors ?? 0}/{orgs?.total_donors ?? 0} active)
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        Control donor business access without deleting historical batch records
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-border text-left text-xs">
                        <thead className="bg-canvas uppercase tracking-wider text-ink-subtle">
                          <tr>
                            <th className="px-4 py-3">Organization</th>
                            <th className="px-4 py-3">Location</th>
                            <th className="px-3 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Control</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {donorOrgs.map((donor) => {
                            const busy = statusBusyId === donor.id;
                            return (
                              <tr key={donor.id} className="hover:bg-canvas/70">
                                <td className="px-4 py-3 font-semibold text-ink">
                                  {donor.organization_name}
                                </td>
                                <td className="px-4 py-3 text-ink-muted">
                                  {donor.address_label || "—"}
                                </td>
                                <td className="whitespace-nowrap px-3 py-3">
                                  <span
                                    className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                                      donor.is_active
                                        ? "bg-forest-50 text-forest-900"
                                        : "bg-stone-200 text-stone-700"
                                    }`}
                                  >
                                    {donor.is_active ? "Active" : "Inactive"}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-right">
                                  {donor.is_active ? (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => setDeactivateTarget(donor)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-urgency-red hover:bg-red-50 disabled:opacity-60"
                                    >
                                      <ShieldBan className="h-3 w-3" aria-hidden="true" />
                                      {busy ? "..." : "Deactivate"}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => applyOrgStatus(donor, true)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-forest-700/25 bg-forest-50 px-2.5 py-1 text-[11px] font-semibold text-forest-900 hover:bg-forest-100 disabled:opacity-60"
                                    >
                                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                      {busy ? "..." : "Activate"}
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </>
            )
          )}
        </div>
      )}

      <section className="space-y-3" aria-labelledby="live-health-heading">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-forest-800" aria-hidden="true" />
          <h2 id="live-health-heading" className="text-base font-semibold text-ink">
            System Diagnostics
          </h2>
        </div>

        {diag.loading && <LoadingSkeleton rows={2} />}
        {!diag.loading && diag.error && (
          <ErrorPanel title="Backend API unreachable" message={diag.error} onRetry={loadAll} />
        )}
        {!diag.loading && diag.data && (
          <div className="card p-5">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-canvas p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Service
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Activity
                    className={`h-4 w-4 ${diag.data.status === "ok" ? "text-leaf-600" : "text-urgency-amber"}`}
                    aria-hidden="true"
                  />
                  {diag.data.status === "ok" ? "Online" : "Degraded"}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-canvas p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  MongoDB
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {diag.data.database?.connected ? `Connected (${diag.data.database.database})` : "Disconnected"}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-canvas p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Demo Mode
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {diag.data.demo_mode ? "Enabled (Dev)" : "Disabled"}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-canvas p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Checked (Local)
                </dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-ink">
                  {formatLocalDateTime(diag.data.timestamp)}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate ${deactivateTarget?.organization_name || "organization"}?`}
        description="This immediately blocks login, removes the organization from live matching and map markers, and preserves all historical batches and rescue events. You can reactivate at any time."
        confirmLabel="Deactivate"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={() => deactivateTarget && applyOrgStatus(deactivateTarget, false)}
        onCancel={() => setDeactivateTarget(null)}
      />
    </AppShell>
  );
}
