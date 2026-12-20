import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, LogIn } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { useLanguage } from "../i18n/useLanguage";
import { BatchForm } from "../features/donor/BatchForm";
import { createBatch, getBatch, updateBatch } from "../services/api";
import { ROLES } from "../utils/constants";

export function BatchFormPage({ mode = "create" }) {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, authLoading, session } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [initialBatch, setInitialBatch] = useState(null);
  const [loading, setLoading] = useState(mode === "edit");
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [serverFields, setServerFields] = useState({});

  useEffect(() => {
    if (mode !== "edit" || !isAuthenticated || !batchId) return;
    let active = true;
    setLoading(true);
    setLoadError("");

    getBatch(batchId)
      .then((data) => {
        if (active) {
          setInitialBatch(data.batch);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Unable to load batch for editing.");
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [mode, isAuthenticated, batchId]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError("");
    setServerFields({});
    try {
      const data =
        mode === "edit" ? await updateBatch(batchId, payload) : await createBatch(payload);
      const saved = data.batch;
      showToast({
        title: mode === "edit" ? "Batch updated" : "Batch created",
        message: `${saved.food_name} (${saved.quantity} ${saved.unit}) saved to MongoDB.`,
        tone: "success",
      });
      navigate(`/donor/batches/${saved.id}`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to save batch.");
      setServerFields(err?.payload?.fields || {});
    } finally {
      setSubmitting(false);
    }
  };

  const title = mode === "edit" ? t("pages.batchEditTitle") : t("pages.batchNewTitle");

  return (
    <AppShell
      title={title}
      subtitle={t("pages.batchFormSubtitle")}
      defaultRole={ROLES.DONOR}
      actions={
        <Link
          to={mode === "edit" && batchId ? `/donor/batches/${batchId}` : "/donor"}
          className="btn-secondary text-xs sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>
      }
    >
      {authLoading ? (
        <LoadingSkeleton rows={4} />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={LogIn}
          title="Sign in required"
          description="Sign in with a Donor or Admin account to create or edit surplus food batches."
          action={
            <Link to={`/login?role=${ROLES.DONOR}`} className="btn-primary text-sm">
              Sign In as Donor
            </Link>
          }
        />
      ) : mode === "edit" && loading ? (
        <LoadingSkeleton rows={5} />
      ) : mode === "edit" && loadError ? (
        <ErrorPanel title="Cannot edit batch" message={loadError} />
      ) : session?.role === ROLES.RECIPIENT ? (
        <ErrorPanel
          title="Donor access required"
          message="Recipient accounts cannot create or edit food donor batches."
        />
      ) : (
        <BatchForm
          key={mode === "edit" ? initialBatch?.id : "new"}
          mode={mode}
          initialBatch={initialBatch}
          defaultLocation={session?.location || null}
          submitting={submitting}
          serverError={serverError}
          serverFields={serverFields}
          onSubmit={handleSubmit}
          onCancel={() =>
            navigate(mode === "edit" && batchId ? `/donor/batches/${batchId}` : "/donor")
          }
        />
      )}
    </AppShell>
  );
}
