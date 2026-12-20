import { lazy, Suspense, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, FlaskConical, HandHeart, ShieldCheck, Store } from "lucide-react";
import heroHills from "../assets/hero-hills.jpg";
import { BrandLogo } from "../components/BrandLogo";
import { ErrorPanel } from "../components/ErrorPanel";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { ThemeToggle } from "../components/ThemeToggle";
import { ViewportFrame } from "../components/ViewportFrame";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { useLanguage } from "../i18n/useLanguage";
import { IS_DEMO_MODE, ROLE_META, ROLES, UNIT_OPTIONS } from "../utils/constants";

const LocationPickerMap = lazy(() =>
  import("../features/map/LocationPickerMap").then((m) => ({ default: m.LocationPickerMap })),
);

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, register, loginDemo } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const hintedRole = useMemo(() => {
    const requested = String(searchParams.get("role") || "").toUpperCase();
    return ROLE_META[requested] ? requested : ROLES.DONOR;
  }, [searchParams]);

  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const [mode, setMode] = useState(initialMode);

  // Sign-in state
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");

  // Registration state (strictly DONOR or RECIPIENT; ADMIN never allowed)
  const [regRole, setRegRole] = useState(
    hintedRole === ROLES.RECIPIENT ? ROLES.RECIPIENT : ROLES.DONOR,
  );
  const [regName, setRegName] = useState("");
  const [regOrg, setRegOrg] = useState("");
  const [regEmail, setRegEmail] = useState(searchParams.get("email") || "");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regAddress, setRegAddress] = useState("");
  const [regLat, setRegLat] = useState("18.5284");
  const [regLng, setRegLng] = useState("73.8567");

  // Recipient-only fields
  const [capTotal, setCapTotal] = useState("100");
  const [capAvail, setCapAvail] = useState("100");
  const [capUnit, setCapUnit] = useState("meals");
  const [maxDist, setMaxDist] = useState("10");
  const [opOpen, setOpOpen] = useState("08:00");
  const [opClose, setOpClose] = useState("21:00");
  const [colStart, setColStart] = useState("08:00");
  const [colEnd, setColEnd] = useState("20:30");
  const [colAvailable, setColAvailable] = useState(true);

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState("");

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setFieldErrors({});
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);

    const result = await login({ email, password });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    const roleMeta = ROLE_META[result.user.role] || ROLE_META[ROLES.DONOR];
    showToast({
      title: `Signed in as ${result.user.organization_name || result.user.name}`,
      message: `Opened ${roleMeta.label} workspace.`,
      tone: "success",
    });
    navigate(roleMeta.homePath);
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const localErrors = {};

    if (!regName.trim()) localErrors.name = "Full name is required.";
    if (!regOrg.trim()) localErrors.organization_name = "Organization name is required.";
    if (!regEmail.trim() || !regEmail.includes("@")) {
      localErrors.email = "Enter a valid email address.";
    }
    if (regPassword.length < 8) {
      localErrors.password = "Password must be at least 8 characters.";
    }
    if (regPassword !== regConfirm) {
      localErrors.confirm_password = "Passwords do not match.";
    }
    if (!regAddress.trim()) {
      localErrors["location.address_label"] = "Address label is required.";
    }

    const latNum = Number(regLat);
    const lngNum = Number(regLng);
    if (regLat.trim() === "" || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      localErrors["location.lat"] = "Latitude must be between -90 and 90.";
    }
    if (regLng.trim() === "" || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      localErrors["location.lng"] = "Longitude must be between -180 and 180.";
    }

    const payload = {
      role: regRole,
      name: regName.trim(),
      organization_name: regOrg.trim(),
      email: regEmail.trim().toLowerCase(),
      password: regPassword,
      phone: regPhone.trim() || undefined,
      location: {
        address_label: regAddress.trim(),
        lat: latNum,
        lng: lngNum,
      },
    };

    if (regRole === ROLES.RECIPIENT) {
      const totalNum = Number(capTotal);
      const availNum = Number(capAvail);
      const distNum = Number(maxDist);
      if (!Number.isFinite(totalNum) || totalNum <= 0) {
        localErrors.capacity_total = "Total capacity must be positive.";
      }
      if (!Number.isFinite(availNum) || availNum < 0) {
        localErrors.capacity_available = "Available capacity must be zero or greater.";
      } else if (Number.isFinite(totalNum) && availNum > totalNum) {
        localErrors.capacity_available = "Available capacity cannot exceed total capacity.";
      }
      if (!Number.isFinite(distNum) || distNum < 0.5 || distNum > 100) {
        localErrors.max_collection_distance_km = "Max distance must be between 0.5 and 100 km.";
      }

      payload.capacity_total = totalNum;
      payload.capacity_available = availNum;
      payload.capacity_unit = capUnit;
      payload.max_collection_distance_km = distNum;
      payload.collection_available = colAvailable;
      payload.operating_hours = {
        open: opOpen,
        close: opClose,
        timezone: "Asia/Kolkata",
        days: [0, 1, 2, 3, 4, 5, 6],
      };
      payload.collection_window = {
        start: colStart,
        end: colEnd,
      };
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError("Please correct the highlighted fields before creating your account.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const result = await register(payload);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fields || {});
      return;
    }

    const roleMeta = ROLE_META[result.user.role] || ROLE_META[ROLES.DONOR];
    showToast({
      title: "Account created!",
      message: `Welcome to AnnYojak, ${result.user.organization_name}.`,
      tone: "success",
    });
    navigate(roleMeta.homePath);
  };

  const handleQuickDemo = async (roleKey) => {
    setError("");
    setFieldErrors({});
    setDemoLoadingRole(roleKey);
    const result = await loginDemo(roleKey);
    setDemoLoadingRole("");

    if (!result.ok) {
      setError(result.error);
      return;
    }

    const roleMeta = ROLE_META[result.user.role] || ROLE_META[ROLES.DONOR];
    showToast({
      title: `Signed in (Demo): ${result.user.organization_name}`,
      message: "Authenticated with backend JWT demo session.",
      tone: "info",
    });
    navigate(roleMeta.homePath);
  };

  return (
    <div className="min-h-screen bg-canvas">
      <ViewportFrame />
      <div className="min-h-screen lg:grid lg:grid-cols-12 min-[851px]:p-2.5">
      <section className="scheme-light relative hidden flex-col justify-between gap-10 overflow-hidden rounded-3xl bg-[#eef4f2] p-10 text-neutral-950 lg:col-span-5 lg:flex xl:p-14">
        <img
          src={heroHills}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#edf3f3]/90 via-[#edf3f3]/65 to-[#1a2810]/70"
        />

        <div className="relative z-10">
          <Link to="/" className="inline-block w-fit rounded-lg">
            <BrandLogo size="lg" />
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <span className="inline-flex rounded-full bg-accent-lime px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-neutral-950">
            Vibe A Thon · PS 08
          </span>
          <h1 className="text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-neutral-950">
            {t("auth.heroTitle")}
          </h1>
          <p className="text-sm leading-6 text-neutral-800">
            {t("brand.tagline")} Register your restaurant, food business, NGO, shelter, or food
            bank—or sign in to manage active rescues.
          </p>
        </div>

        <div className="relative z-10 rounded-2xl border border-white/25 bg-neutral-950/80 p-4 text-xs leading-5 text-neutral-100 backdrop-blur">
          <p className="font-semibold text-accent-lime">Security & Role Controls</p>
          <p className="mt-1 opacity-90">
            Passwords are hashed server-side with scrypt and sessions use signed HS256 JWT tokens.
            Self-registration supports <strong>Donor</strong> and <strong>Recipient</strong> roles
            only; admin accounts cannot be self-created.
          </p>
        </div>
      </section>

      <section className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:px-14">
        <div className={`mx-auto w-full ${mode === "register" ? "max-w-xl" : "max-w-md"}`}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("common.backToHome")}
            </Link>
            <div className="flex items-center gap-2.5">
              <LanguageSwitcher />
              <div className="lg:hidden">
                <BrandLogo size="sm" />
              </div>
            </div>
          </div>

          <div className="card rounded-3xl p-6 sm:p-8">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-muted p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
                className={`rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-frame text-ink shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {t("common.signIn")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => switchMode("register")}
                className={`rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-frame text-ink shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {t("common.signUp")}
              </button>
            </div>

            {mode === "login" ? (
              <>
                <h2 className="text-2xl font-bold tracking-tight text-ink">
                  {t("auth.signInTitle")}
                </h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  {t("auth.signInSubtitle")}
                </p>

                {error && (
                  <div className="mt-5">
                    <ErrorPanel title="Sign-in failed" message={error} />
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} noValidate className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-ink">
                      {t("auth.emailLabel")}
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@organization.org"
                      className="input-field"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-ink">
                      {t("auth.passwordLabel")}
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="input-field"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || Boolean(demoLoadingRole)}
                    className="btn-primary w-full py-2.5"
                  >
                    {submitting ? t("auth.signingIn") : t("common.signIn")}
                  </button>

                  <p className="flex items-start gap-2 text-[11px] leading-4 text-ink-subtle">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" aria-hidden="true" />
                    <span>Authenticated via Flask REST API with server-verified roles and MongoDB users.</span>
                  </p>
                </form>

                {IS_DEMO_MODE && (
                  <div className="mt-7 border-t border-border pt-6">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      <FlaskConical className="h-3.5 w-3.5 text-urgency-amber dark:text-amber-300" aria-hidden="true" />
                      <span>{t("auth.quickDemoTitle")}</span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Uses seeded fictional Pune accounts via{" "}
                      <code className="rounded bg-stone-100 px-1 text-[11px]">/api/auth/demo-login</code>
                      {" "}with no credentials embedded in the browser.
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {Object.values(ROLES).map((roleKey) => {
                        const isHinted = hintedRole === roleKey;
                        const busy = demoLoadingRole === roleKey;
                        return (
                          <button
                            key={roleKey}
                            type="button"
                            disabled={submitting || Boolean(demoLoadingRole)}
                            onClick={() => handleQuickDemo(roleKey)}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                              isHinted
                                ? "border-forest-900 bg-forest-50 text-forest-900 hover:bg-forest-100"
                                : "border-border bg-surface text-ink hover:bg-stone-100"
                            }`}
                          >
                            {busy ? "Loading..." : `${ROLE_META[roleKey].label} Demo`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold tracking-tight text-ink">
                  {t("auth.signUpTitle")}
                </h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  {t("auth.signUpSubtitle")}
                </p>

                {error && (
                  <div className="mt-5">
                    <ErrorPanel title="Registration failed" message={error} />
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} noValidate className="mt-6 space-y-5">
                  <div>
                    <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                      Account Type *
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Account role">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={regRole === ROLES.DONOR}
                        onClick={() => setRegRole(ROLES.DONOR)}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                          regRole === ROLES.DONOR
                            ? "border-forest-900 bg-forest-50 text-forest-950"
                            : "border-border bg-canvas text-ink-muted hover:text-ink"
                        }`}
                      >
                        <Store className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="block text-sm font-semibold">Donor</span>
                          <span className="block text-[11px] opacity-80">Restaurant / Food Business</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={regRole === ROLES.RECIPIENT}
                        onClick={() => setRegRole(ROLES.RECIPIENT)}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                          regRole === ROLES.RECIPIENT
                            ? "border-forest-900 bg-forest-50 text-forest-950"
                            : "border-border bg-canvas text-ink-muted hover:text-ink"
                        }`}
                      >
                        <HandHeart className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="block text-sm font-semibold">Recipient</span>
                          <span className="block text-[11px] opacity-80">NGO / Shelter / Food Bank</span>
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-ink">
                        Contact Person Name *
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g. Anjali Kulkarni"
                        className="input-field"
                      />
                      {fieldErrors.name && <p className="mt-1 text-xs text-urgency-red">{fieldErrors.name}</p>}
                    </div>

                    <div>
                      <label htmlFor="reg-org" className="mb-1 block text-xs font-medium text-ink">
                        Organization Name *
                      </label>
                      <input
                        id="reg-org"
                        type="text"
                        value={regOrg}
                        onChange={(e) => setRegOrg(e.target.value)}
                        placeholder={regRole === ROLES.DONOR ? "Green Plate Kitchen" : "JanSeva Food Bank"}
                        className="input-field"
                      />
                      {fieldErrors.organization_name && (
                        <p className="mt-1 text-xs text-urgency-red">{fieldErrors.organization_name}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-ink">
                        Work Email *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="contact@organization.org"
                        className="input-field"
                      />
                      {fieldErrors.email && <p className="mt-1 text-xs text-urgency-red">{fieldErrors.email}</p>}
                    </div>

                    <div>
                      <label htmlFor="reg-phone" className="mb-1 block text-xs font-medium text-ink">
                        Phone (private, optional)
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="+91-90000-00000"
                        className="input-field"
                      />
                      {fieldErrors.phone && <p className="mt-1 text-xs text-urgency-red">{fieldErrors.phone}</p>}
                    </div>

                    <div>
                      <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-ink">
                        Password (min 8 chars) *
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="input-field"
                      />
                      {fieldErrors.password && (
                        <p className="mt-1 text-xs text-urgency-red">{fieldErrors.password}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium text-ink">
                        Confirm Password *
                      </label>
                      <input
                        id="reg-confirm"
                        type="password"
                        autoComplete="new-password"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        placeholder="Repeat password"
                        className="input-field"
                      />
                      {fieldErrors.confirm_password && (
                        <p className="mt-1 text-xs text-urgency-red">{fieldErrors.confirm_password}</p>
                      )}
                    </div>
                  </div>

                  <fieldset className="space-y-3 rounded-xl border border-border bg-canvas p-4">
                    <legend className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                      Organization Location
                    </legend>
                    <div>
                      <label htmlFor="reg-address" className="mb-1 block text-xs font-medium text-ink">
                        Address / Area Label *
                      </label>
                      <input
                        id="reg-address"
                        type="text"
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                        placeholder="e.g. Erandwane, Pune"
                        className="input-field bg-white"
                      />
                      {fieldErrors["location.address_label"] && (
                        <p className="mt-1 text-xs text-urgency-red">
                          {fieldErrors["location.address_label"]}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="reg-lat" className="mb-1 block text-xs font-medium text-ink">
                          Latitude *
                        </label>
                        <input
                          id="reg-lat"
                          type="number"
                          step="any"
                          value={regLat}
                          onChange={(e) => setRegLat(e.target.value)}
                          className="input-field bg-white"
                        />
                        {fieldErrors["location.lat"] && (
                          <p className="mt-1 text-xs text-urgency-red">{fieldErrors["location.lat"]}</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="reg-lng" className="mb-1 block text-xs font-medium text-ink">
                          Longitude *
                        </label>
                        <input
                          id="reg-lng"
                          type="number"
                          step="any"
                          value={regLng}
                          onChange={(e) => setRegLng(e.target.value)}
                          className="input-field bg-white"
                        />
                        {fieldErrors["location.lng"] && (
                          <p className="mt-1 text-xs text-urgency-red">{fieldErrors["location.lng"]}</p>
                        )}
                      </div>
                    </div>
                    <Suspense
                      fallback={
                        <div className="flex h-52 items-center justify-center rounded-xl border border-border bg-stone-100 text-xs text-ink-subtle">
                          Loading interactive map...
                        </div>
                      }
                    >
                      <LocationPickerMap
                        lat={regLat}
                        lng={regLng}
                        heightClass="h-52"
                        onChange={({ lat: nextLat, lng: nextLng }) => {
                          setRegLat(String(nextLat));
                          setRegLng(String(nextLng));
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next["location.lat"];
                            delete next["location.lng"];
                            return next;
                          });
                        }}
                        ariaLabel="Interactive map to pick organization location coordinates"
                      />
                    </Suspense>
                    <p className="text-[11px] text-ink-subtle">
                      Default pin starts at central Pune; click or drag to set your organization’s
                      exact coordinates for distance-based matching.
                    </p>
                  </fieldset>

                  {regRole === ROLES.RECIPIENT && (
                    <fieldset className="space-y-3 rounded-xl border border-forest-700/20 bg-forest-50/50 p-4">
                      <legend className="text-xs font-semibold uppercase tracking-wider text-forest-900">
                        Recipient Capacity & Pickup Hours
                      </legend>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label htmlFor="reg-cap-total" className="mb-1 block text-xs font-medium text-ink">
                            Total Capacity *
                          </label>
                          <input
                            id="reg-cap-total"
                            type="number"
                            min="1"
                            value={capTotal}
                            onChange={(e) => setCapTotal(e.target.value)}
                            className="input-field bg-white"
                          />
                          {fieldErrors.capacity_total && (
                            <p className="mt-1 text-xs text-urgency-red">{fieldErrors.capacity_total}</p>
                          )}
                        </div>
                        <div>
                          <label htmlFor="reg-cap-avail" className="mb-1 block text-xs font-medium text-ink">
                            Available Now *
                          </label>
                          <input
                            id="reg-cap-avail"
                            type="number"
                            min="0"
                            value={capAvail}
                            onChange={(e) => setCapAvail(e.target.value)}
                            className="input-field bg-white"
                          />
                          {fieldErrors.capacity_available && (
                            <p className="mt-1 text-xs text-urgency-red">
                              {fieldErrors.capacity_available}
                            </p>
                          )}
                        </div>
                        <div>
                          <label htmlFor="reg-cap-unit" className="mb-1 block text-xs font-medium text-ink">
                            Unit *
                          </label>
                          <select
                            id="reg-cap-unit"
                            value={capUnit}
                            onChange={(e) => setCapUnit(e.target.value)}
                            className="input-field bg-white"
                          >
                            {UNIT_OPTIONS.map((u) => (
                              <option key={u.value} value={u.value}>
                                {u.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <label htmlFor="reg-op-open" className="mb-1 block text-[11px] font-medium text-ink">
                            Open
                          </label>
                          <input
                            id="reg-op-open"
                            type="time"
                            value={opOpen}
                            onChange={(e) => setOpOpen(e.target.value)}
                            className="input-field bg-white"
                          />
                        </div>
                        <div>
                          <label htmlFor="reg-op-close" className="mb-1 block text-[11px] font-medium text-ink">
                            Close
                          </label>
                          <input
                            id="reg-op-close"
                            type="time"
                            value={opClose}
                            onChange={(e) => setOpClose(e.target.value)}
                            className="input-field bg-white"
                          />
                        </div>
                        <div>
                          <label htmlFor="reg-col-start" className="mb-1 block text-[11px] font-medium text-ink">
                            Pickup Start
                          </label>
                          <input
                            id="reg-col-start"
                            type="time"
                            value={colStart}
                            onChange={(e) => setColStart(e.target.value)}
                            className="input-field bg-white"
                          />
                        </div>
                        <div>
                          <label htmlFor="reg-col-end" className="mb-1 block text-[11px] font-medium text-ink">
                            Pickup End
                          </label>
                          <input
                            id="reg-col-end"
                            type="time"
                            value={colEnd}
                            onChange={(e) => setColEnd(e.target.value)}
                            className="input-field bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="reg-max-dist" className="mb-1 block text-xs font-medium text-ink">
                            Max Distance (km)
                          </label>
                          <input
                            id="reg-max-dist"
                            type="number"
                            min="0.5"
                            max="100"
                            step="0.5"
                            value={maxDist}
                            onChange={(e) => setMaxDist(e.target.value)}
                            className="input-field bg-white"
                          />
                          {fieldErrors.max_collection_distance_km && (
                            <p className="mt-1 text-xs text-urgency-red">
                              {fieldErrors.max_collection_distance_km}
                            </p>
                          )}
                        </div>
                        <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-lg border border-border bg-white px-3 py-2.5 text-xs font-medium text-ink">
                          <input
                            type="checkbox"
                            checked={colAvailable}
                            onChange={(e) => setColAvailable(e.target.checked)}
                            className="h-4 w-4 rounded border-stone-300 text-forest-900"
                          />
                          Pickup available now
                        </label>
                      </div>
                    </fieldset>
                  )}

                  <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                    {submitting
                      ? "Creating Account..."
                      : `Create ${regRole === ROLES.DONOR ? "Donor" : "Recipient NGO"} Account`}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
      </div>
      <ThemeToggle floating />
    </div>
  );
}
