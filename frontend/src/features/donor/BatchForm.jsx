import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Clock, Info, MapPin, Sparkles } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { UrgencyBadge } from "../../components/UrgencyBadge";
import { getUrgencyRules, parseListingWithAi } from "../../services/api";

const LocationPickerMap = lazy(() =>
  import("../map/LocationPickerMap").then((m) => ({ default: m.LocationPickerMap })),
);
import {
  CATEGORY_OPTIONS,
  STORAGE_OPTIONS,
  UNIT_OPTIONS,
} from "../../utils/constants";
import {
  formatRemainingMinutes,
  isoToLocalInput,
  localInputToUtcIso,
} from "../../utils/formatters";
import { computeUrgencyPreview } from "../../utils/urgency";

function buildDefaultDates() {
  const now = Date.now();
  const prep = new Date(now - 30 * 60 * 1000).toISOString();
  const safe = new Date(now + 4 * 60 * 60 * 1000).toISOString();
  return { prep: isoToLocalInput(prep), safe: isoToLocalInput(safe) };
}

export function BatchForm({
  initialBatch = null,
  defaultLocation = null,
  mode = "create",
  submitting = false,
  serverError = "",
  serverFields = {},
  onSubmit,
  onCancel,
}) {
  const defaults = buildDefaultDates();
  const [foodName, setFoodName] = useState(initialBatch?.food_name || "");
  const [category, setCategory] = useState(initialBatch?.category || "cooked_meals");
  const [quantity, setQuantity] = useState(
    initialBatch?.quantity !== undefined && initialBatch?.quantity !== null
      ? String(initialBatch.quantity)
      : "",
  );
  const [unit, setUnit] = useState(initialBatch?.unit || "meals");
  const [preparedAt, setPreparedAt] = useState(
    initialBatch?.prepared_at ? isoToLocalInput(initialBatch.prepared_at) : defaults.prep,
  );
  const [safeUntil, setSafeUntil] = useState(
    initialBatch?.safe_until ? isoToLocalInput(initialBatch.safe_until) : defaults.safe,
  );
  const [storageCondition, setStorageCondition] = useState(
    initialBatch?.storage_condition || "hot_held",
  );
  const [storageTemp, setStorageTemp] = useState(
    initialBatch?.storage_temperature_c !== undefined &&
      initialBatch?.storage_temperature_c !== null
      ? String(initialBatch.storage_temperature_c)
      : "",
  );
  const [addressLabel, setAddressLabel] = useState(
    initialBatch?.pickup_location?.address_label || defaultLocation?.address_label || "",
  );
  const [lat, setLat] = useState(
    initialBatch?.pickup_location?.lat !== undefined && initialBatch?.pickup_location?.lat !== null
      ? String(initialBatch.pickup_location.lat)
      : defaultLocation?.lat !== undefined && defaultLocation?.lat !== null
        ? String(defaultLocation.lat)
        : "",
  );
  const [lng, setLng] = useState(
    initialBatch?.pickup_location?.lng !== undefined && initialBatch?.pickup_location?.lng !== null
      ? String(initialBatch.pickup_location.lng)
      : defaultLocation?.lng !== undefined && defaultLocation?.lng !== null
        ? String(defaultLocation.lng)
        : "",
  );
  const [imageUrl, setImageUrl] = useState(initialBatch?.image_url || "");
  const [notes, setNotes] = useState(initialBatch?.notes || "");
  const [status, setStatus] = useState(initialBatch?.status || "AVAILABLE");
  const [localErrors, setLocalErrors] = useState({});
  const [urgencyRules, setUrgencyRules] = useState(null);
  const [quickText, setQuickText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseFeedback, setParseFeedback] = useState(null);

  const handleQuickParse = async () => {
    const trimmed = quickText.trim();
    if (trimmed.length < 5) {
      setParseFeedback({
        tone: "error",
        message: "Enter at least a short sentence (e.g. '80 packs chilled sandwiches safe for 5 hours').",
      });
      return;
    }
    setParsing(true);
    setParseFeedback(null);
    try {
      const data = await parseListingWithAi(trimmed);
      const d = data?.draft || {};
      if (d.food_name) setFoodName(d.food_name);
      if (d.category) setCategory(d.category);
      if (d.quantity !== undefined) setQuantity(String(d.quantity));
      if (d.unit) setUnit(d.unit);
      if (d.storage_condition) setStorageCondition(d.storage_condition);
      if (d.storage_temperature_c !== undefined) setStorageTemp(String(d.storage_temperature_c));
      if (d.prepared_at) setPreparedAt(isoToLocalInput(d.prepared_at));
      if (d.safe_until) setSafeUntil(isoToLocalInput(d.safe_until));
      if (d.notes) setNotes(d.notes);
      setLocalErrors({});
      setParseFeedback({
        tone: data.fallback ? "info" : "success",
        sourceLabel: data.fallback ? "Deterministic fallback parser" : `AI draft (${data.provider})`,
        message: data.disclaimer,
        warnings: data.warnings || [],
      });
    } catch (err) {
      setParseFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Could not parse listing note.",
      });
    } finally {
      setParsing(false);
    }
  };

  useEffect(() => {
    let active = true;
    getUrgencyRules()
      .then((rules) => {
        if (active) setUrgencyRules(rules);
      })
      .catch(() => {
        // Preview is informational only; server remains authoritative on save.
      });
    return () => {
      active = false;
    };
  }, []);

  const urgencyPreview = useMemo(() => {
    const safeIso = localInputToUtcIso(safeUntil);
    return computeUrgencyPreview({
      safeUntilIso: safeIso,
      category,
      storageCondition,
      rules: urgencyRules,
    });
  }, [safeUntil, category, storageCondition, urgencyRules]);

  const errors = { ...serverFields, ...localErrors };

  const applyOrgLocation = () => {
    if (!defaultLocation) return;
    setAddressLabel(defaultLocation.address_label || "");
    setLat(defaultLocation.lat !== undefined ? String(defaultLocation.lat) : "");
    setLng(defaultLocation.lng !== undefined ? String(defaultLocation.lng) : "");
    setLocalErrors((prev) => {
      const next = { ...prev };
      delete next["pickup_location.address_label"];
      delete next["pickup_location.lat"];
      delete next["pickup_location.lng"];
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};

    const trimmedName = foodName.trim();
    if (!trimmedName) nextErrors.food_name = "Food name is required.";

    const qtyNum = Number(quantity);
    if (!quantity.trim() || !Number.isFinite(qtyNum) || qtyNum <= 0) {
      nextErrors.quantity = "Quantity must be a positive number.";
    }

    const prepIso = localInputToUtcIso(preparedAt);
    const safeIso = localInputToUtcIso(safeUntil);
    if (!prepIso) nextErrors.prepared_at = "Enter a valid preparation date and time.";
    if (!safeIso) nextErrors.safe_until = "Enter a valid safe-consumption deadline.";
    if (prepIso && safeIso) {
      if (new Date(safeIso) <= new Date(prepIso)) {
        nextErrors.safe_until = "Safe-consumption deadline must be after preparation time.";
      } else if (new Date(safeIso) <= new Date()) {
        nextErrors.safe_until = "Safe-consumption deadline must be in the future.";
      }
    }

    if (storageTemp.trim() !== "") {
      const tempNum = Number(storageTemp);
      if (!Number.isFinite(tempNum) || tempNum < -40 || tempNum > 100) {
        nextErrors.storage_temperature_c = "Temperature must be between -40 and 100 °C.";
      }
    }

    if (!addressLabel.trim()) {
      nextErrors["pickup_location.address_label"] = "Pickup address label is required.";
    }
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (lat.trim() === "" || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      nextErrors["pickup_location.lat"] = "Latitude must be between -90 and 90.";
    }
    if (lng.trim() === "" || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      nextErrors["pickup_location.lng"] = "Longitude must be between -180 and 180.";
    }

    if (imageUrl.trim() && !/^https?:\/\//i.test(imageUrl.trim())) {
      nextErrors.image_url = "Image URL must start with http:// or https://.";
    }

    setLocalErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      food_name: trimmedName,
      category,
      quantity: qtyNum,
      unit,
      prepared_at: prepIso,
      safe_until: safeIso,
      storage_condition: storageCondition,
      storage_temperature_c: storageTemp.trim() === "" ? null : Number(storageTemp),
      pickup_location: {
        address_label: addressLabel.trim(),
        lat: latNum,
        lng: lngNum,
      },
      image_url: imageUrl.trim() || null,
      notes: notes.trim() || null,
      status: status === "DRAFT" ? "DRAFT" : "AVAILABLE",
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="card space-y-6 p-6 sm:p-8">
      {serverError && <ErrorPanel title="Could not save batch" message={serverError} />}

      {mode === "create" && (
        <div className="space-y-3 rounded-xl border border-forest-700/20 bg-forest-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-forest-800" aria-hidden="true" />
              <p className="text-sm font-semibold text-forest-950">
                Quick-Fill Draft from Note (Optional AI)
              </p>
            </div>
            <span className="text-[11px] font-medium text-forest-800">
              Never auto-submits · Server validates
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder="e.g. 80 packs chilled veg sandwiches packed 30 min ago, safe for 5 hours, 4°C"
              aria-label="Describe surplus food to draft form fields"
              className="input-field bg-white"
            />
            <button
              type="button"
              disabled={parsing}
              onClick={handleQuickParse}
              className="btn-secondary shrink-0 border-forest-700/30 bg-white text-forest-900 hover:bg-forest-100"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {parsing ? "Parsing..." : "Parse into Draft"}
            </button>
          </div>
          {parseFeedback && (
            <div
              role={parseFeedback.tone === "error" ? "alert" : "status"}
              className={`rounded-lg border px-3 py-2 text-xs leading-5 ${
                parseFeedback.tone === "error"
                  ? "border-red-200 bg-red-50 text-red-900"
                  : parseFeedback.tone === "success"
                    ? "border-forest-700/25 bg-white text-forest-950"
                    : "border-amber-200 bg-amber-50 text-amber-950"
              }`}
            >
              {parseFeedback.sourceLabel && (
                <p className="font-semibold">{parseFeedback.sourceLabel}</p>
              )}
              <p>{parseFeedback.message}</p>
              {parseFeedback.warnings?.length > 0 && (
                <ul className="mt-1 list-disc pl-4 opacity-90">
                  {parseFeedback.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="food-name" className="mb-1.5 block text-sm font-medium text-ink">
            Food Name *
          </label>
          <input
            id="food-name"
            type="text"
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
            placeholder="e.g. Cooked Veg Biryani Trays"
            maxLength={140}
            className="input-field"
          />
          {errors.food_name && <p className="mt-1 text-xs text-urgency-red">{errors.food_name}</p>}
        </div>

        <div>
          <label htmlFor="batch-category" className="mb-1.5 block text-sm font-medium text-ink">
            Category *
          </label>
          <select
            id="batch-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.category && <p className="mt-1 text-xs text-urgency-red">{errors.category}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="batch-quantity" className="mb-1.5 block text-sm font-medium text-ink">
              Quantity *
            </label>
            <input
              id="batch-quantity"
              type="number"
              min="0.1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="100"
              className="input-field"
            />
            {errors.quantity && <p className="mt-1 text-xs text-urgency-red">{errors.quantity}</p>}
          </div>
          <div>
            <label htmlFor="batch-unit" className="mb-1.5 block text-sm font-medium text-ink">
              Unit *
            </label>
            <select
              id="batch-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="input-field"
            >
              {UNIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.unit && <p className="mt-1 text-xs text-urgency-red">{errors.unit}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="prepared-at" className="mb-1.5 block text-sm font-medium text-ink">
            Preparation Date & Time (Local) *
          </label>
          <input
            id="prepared-at"
            type="datetime-local"
            value={preparedAt}
            onChange={(e) => setPreparedAt(e.target.value)}
            className="input-field"
          />
          {errors.prepared_at && (
            <p className="mt-1 text-xs text-urgency-red">{errors.prepared_at}</p>
          )}
        </div>

        <div>
          <label htmlFor="safe-until" className="mb-1.5 block text-sm font-medium text-ink">
            Safe-Consumption Deadline (Local) *
          </label>
          <input
            id="safe-until"
            type="datetime-local"
            value={safeUntil}
            onChange={(e) => setSafeUntil(e.target.value)}
            className="input-field"
          />
          {errors.safe_until && <p className="mt-1 text-xs text-urgency-red">{errors.safe_until}</p>}
        </div>

        <div>
          <label htmlFor="storage-condition" className="mb-1.5 block text-sm font-medium text-ink">
            Storage Condition *
          </label>
          <select
            id="storage-condition"
            value={storageCondition}
            onChange={(e) => setStorageCondition(e.target.value)}
            className="input-field"
          >
            {STORAGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.storage_condition && (
            <p className="mt-1 text-xs text-urgency-red">{errors.storage_condition}</p>
          )}
        </div>

        <div>
          <label htmlFor="storage-temp" className="mb-1.5 block text-sm font-medium text-ink">
            Storage Temperature (°C, optional)
          </label>
          <input
            id="storage-temp"
            type="number"
            step="0.5"
            value={storageTemp}
            onChange={(e) => setStorageTemp(e.target.value)}
            placeholder="e.g. 62 or 4"
            className="input-field"
          />
          {errors.storage_temperature_c && (
            <p className="mt-1 text-xs text-urgency-red">{errors.storage_temperature_c}</p>
          )}
        </div>
      </div>

      <fieldset className="space-y-4 rounded-xl border border-border bg-canvas p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="flex items-center gap-2 text-sm font-semibold text-ink">
            <MapPin className="h-4 w-4 text-forest-800" aria-hidden="true" />
            Pickup Location
          </legend>
          {defaultLocation?.lat !== undefined && (
            <button
              type="button"
              onClick={applyOrgLocation}
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              Use organization location
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
          <div className="sm:col-span-3">
            <label htmlFor="pickup-address" className="mb-1 block text-xs font-medium text-ink">
              Address Label *
            </label>
            <input
              id="pickup-address"
              type="text"
              value={addressLabel}
              onChange={(e) => setAddressLabel(e.target.value)}
              placeholder="e.g. FC Road, Pune"
              className="input-field"
            />
            {errors["pickup_location.address_label"] && (
              <p className="mt-1 text-xs text-urgency-red">
                {errors["pickup_location.address_label"]}
              </p>
            )}
          </div>
          <div className="sm:col-span-3 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pickup-lat" className="mb-1 block text-xs font-medium text-ink">
                Latitude *
              </label>
              <input
                id="pickup-lat"
                type="number"
                step="any"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="18.5284"
                className="input-field"
              />
              {errors["pickup_location.lat"] && (
                <p className="mt-1 text-xs text-urgency-red">{errors["pickup_location.lat"]}</p>
              )}
            </div>
            <div>
              <label htmlFor="pickup-lng" className="mb-1 block text-xs font-medium text-ink">
                Longitude *
              </label>
              <input
                id="pickup-lng"
                type="number"
                step="any"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="73.8412"
                className="input-field"
              />
              {errors["pickup_location.lng"] && (
                <p className="mt-1 text-xs text-urgency-red">{errors["pickup_location.lng"]}</p>
              )}
            </div>
          </div>
        </div>
        <Suspense
          fallback={
            <div className="flex h-56 items-center justify-center rounded-xl border border-border bg-stone-100 text-xs text-ink-subtle">
              Loading interactive map...
            </div>
          }
        >
          <LocationPickerMap
            lat={lat}
            lng={lng}
            onChange={({ lat: nextLat, lng: nextLng }) => {
              setLat(String(nextLat));
              setLng(String(nextLng));
              setLocalErrors((prev) => {
                const next = { ...prev };
                delete next["pickup_location.lat"];
                delete next["pickup_location.lng"];
                return next;
              });
            }}
            ariaLabel="Interactive map to pick pickup location coordinates"
          />
        </Suspense>

        <p className="text-[11px] text-ink-subtle">
          Validated coordinates are required for Haversine matching—missing coordinates are never
          treated as 0 km.
        </p>
      </fieldset>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="batch-status" className="mb-1.5 block text-sm font-medium text-ink">
            Listing Status
          </label>
          <select
            id="batch-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field"
          >
            <option value="AVAILABLE">Available (Ready for matching)</option>
            <option value="DRAFT">Draft (Save for later)</option>
          </select>
          {errors.status && <p className="mt-1 text-xs text-urgency-red">{errors.status}</p>}
        </div>

        <div>
          <label htmlFor="image-url" className="mb-1.5 block text-sm font-medium text-ink">
            Optional Image URL
          </label>
          <input
            id="image-url"
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className="input-field"
          />
          {errors.image_url && <p className="mt-1 text-xs text-urgency-red">{errors.image_url}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="batch-notes" className="mb-1.5 block text-sm font-medium text-ink">
            Handling Notes & Allergens (optional)
          </label>
          <textarea
            id="batch-notes"
            rows={3}
            maxLength={600}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Packaging format, vegetarian/allergen info, pickup gate instructions..."
            className="input-field"
          />
          {errors.notes && <p className="mt-1 text-xs text-urgency-red">{errors.notes}</p>}
        </div>
      </div>

      {urgencyPreview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-canvas px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-forest-800" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-ink">
                Urgency Preview ({formatRemainingMinutes(urgencyPreview.remainingMinutes)})
              </p>
              <p className="text-[11px] text-ink-subtle">
                {Math.round(urgencyPreview.windowMinutes / 60)}h category window ×{" "}
                {urgencyPreview.multiplier} storage multiplier — server recalculates on save.
              </p>
            </div>
          </div>
          <UrgencyBadge level={urgencyPreview.level} score={urgencyPreview.score} />
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-forest-700/15 bg-forest-50/70 p-4 text-xs leading-5 text-forest-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest-800" aria-hidden="true" />
        <p>
          <strong>Donor responsibility:</strong> Timestamps are converted from your local time and
          stored in UTC. Please provide accurate handling conditions and safe-consumption
          deadlines—AnnYojak’s upcoming urgency indicator does not certify food safety.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
        )}
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting
            ? mode === "edit"
              ? "Saving Changes..."
              : "Creating Batch..."
            : mode === "edit"
              ? "Save Changes"
              : status === "DRAFT"
                ? "Save as Draft"
                : "Publish Surplus Batch"}
        </button>
      </div>
    </form>
  );
}
