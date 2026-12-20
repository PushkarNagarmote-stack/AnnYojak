import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LogIn, Route } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { StatusBadge } from "../components/StatusBadge";
import { UrgencyBadge } from "../components/UrgencyBadge";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../i18n/useLanguage";
import { Timeline } from "../features/tracking/Timeline";
import { getBatch, getBatchTimeline, listBatches } from "../services/api";
import { ROLES } from "../utils/constants";

export function TrackingPage() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, authLoading } = useAuth();
  const { t } = useLanguage();

  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadListAndDetail = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    try {
      const listData = await listBatches({});
      const all = listData.batches || [];
      setBatches(all);

      const targetId = batchId || all[0]?.id;
      if (!targetId) {
        setSelectedBatch(null);
        setEvents([]);
        return;
      }

      const [bData, tData] = await Promise.all([
        getBatch(targetId),
        getBatchTimeline(targetId),
      ]);
      setSelectedBatch(bData.batch);
      setEvents(tData.events || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load rescue chain timeline.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, batchId]);

  useEffect(() => {
    loadListAndDetail();
  }, [loadListAndDetail]);

  return (
    <AppShell
      title={t("pages.trackingTitle")}
      subtitle={t("pages.trackingSubtitle")}
      defaultRole={ROLES.DONOR}
    >
      {authLoading ? (
        <LoadingSkeleton rows={4} />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={LogIn}
          title="Sign in to track rescue chains"
          description="Rescue chain timelines contain batch lifecycle events protected by role and ownership permissions."
          action={
            <Link to="/login" className="btn-primary text-sm">
              Sign In
            </Link>
          }
        />
      ) : loading ? (
        <LoadingSkeleton rows={5} />
      ) : error ? (
        <ErrorPanel title="Unable to load rescue chain" message={error} onRetry={loadListAndDetail} />
      ) : batches.length === 0 ? (
        <EmptyState
          icon={Route}
          title="No accessible batches to track"
          description="Create or receive an offer on a surplus batch to see its confirmed and planned rescue-chain timeline."
        />
      ) : (
        <div className="space-y-6">
          <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label htmlFor="tracking-batch-select" className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Select Batch
              </label>
              <select
                id="tracking-batch-select"
                value={selectedBatch?.id || ""}
                onChange={(e) => navigate(`/tracking/${e.target.value}`)}
                className="input-field mt-1 sm:min-w-[320px]"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.food_name} ({b.quantity} {b.unit}) — {b.status}
                  </option>
                ))}
              </select>
            </div>
            {selectedBatch && (
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedBatch.status} />
                {selectedBatch.urgency_level && (
                  <UrgencyBadge
                    level={selectedBatch.urgency_level}
                    score={selectedBatch.urgency_score}
                  />
                )}
              </div>
            )}
          </div>

          {selectedBatch && (
            <section className="card p-6 sm:p-8">
              <div className="mb-6 border-b border-border pb-4">
                <h2 className="text-xl font-bold text-ink">{selectedBatch.food_name}</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {selectedBatch.quantity} {selectedBatch.unit}
                  {selectedBatch.donor_organization_name
                    ? ` · ${selectedBatch.donor_organization_name}`
                    : ""}
                  {selectedBatch.pickup_location?.address_label
                    ? ` · ${selectedBatch.pickup_location.address_label}`
                    : ""}
                </p>
              </div>
              <Timeline events={events} batchStatus={selectedBatch.status} />
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
