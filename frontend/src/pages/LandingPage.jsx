import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Lock,
  Mail,
  MapPin,
  Menu,
  Route,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import heroHills from "../assets/hero-hills.jpg";
import { BrandLogo } from "../components/BrandLogo";
import { HowItWorksTimeline } from "../components/HowItWorksTimeline";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { ScrollRevealText } from "../components/ScrollRevealText";
import { SplitCtaButton } from "../components/SplitCtaButton";
import { StatusBadge } from "../components/StatusBadge";
import { ThemeToggle } from "../components/ThemeToggle";
import { UrgencyBadge } from "../components/UrgencyBadge";
import { ViewportFrame } from "../components/ViewportFrame";
import { useLanguage } from "../i18n/useLanguage";
import { LANDING_DEMO_METRICS, ROLES } from "../utils/constants";

const MARQUEE_ORGS = [
  "Spice Courtyard",
  "Aasha Kitchen",
  "Sahyadri Food Bank",
  "Sunrise Hearth",
  "Nirmaan Roti Bank",
  "Deccan Fresh",
  "Seva Ashray",
  "Ankur Hostel Mess",
];

const DEMO_SPOTLIGHTS = [
  {
    id: "aasha",
    initials: "MD",
    name: "Meera Deshmukh",
    role: "Operations Lead @ Aasha Community Kitchen (Demo)",
    orgShort: "Aasha Kitchen",
    quote:
      "Instead of getting surprise phone calls when our cold room is already full, AnnYojak only sends cooked-meal offers that match our live capacity, vehicle availability, and evening pickup window.",
  },
  {
    id: "spice",
    initials: "AK",
    name: "Aarav Kulkarni",
    role: "Head Chef @ Spice Courtyard Kitchen (Demo)",
    orgShort: "Spice Courtyard",
    quote:
      "Listing leftover biryani trays takes under a minute. Seeing the deterministic urgency score alongside why each NGO ranked #1 gives our kitchen team total clarity before service closes.",
  },
  {
    id: "sahyadri",
    initials: "KG",
    name: "Kavita Gokhale",
    role: "Coordinator @ Sahyadri Food Bank (Demo)",
    orgShort: "Sahyadri Bank",
    quote:
      "Every handoff from available to offered, accepted, collected, and delivered lands on a shared timestamped timeline—no lost spreadsheets and no double-booked pickup vans.",
  },
  {
    id: "nirmaan",
    initials: "AB",
    name: "Ananya Bhide",
    role: "Lead @ Nirmaan Roti Bank (Demo)",
    orgShort: "Nirmaan Roti",
    quote:
      "Strict exact-unit matching means our kg-measured bakery pickups never get mixed up with plated-meal requests. Transparent eligibility rules save volunteers wasted trips.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Is the 0–100 urgency score an AI prediction or food-safety certification?",
    a: "No. AnnYojak's urgency score is a transparent, deterministic redistribution-priority planning indicator computed from remaining time, category baseline windows, and storage multipliers. It is not food-safety certification—donors remain responsible for accurate handling details and safe-consumption deadlines.",
  },
  {
    q: "How does Dynamic NGO Matching prevent wasted trips?",
    a: "Before scoring any organization, AnnYojak filters out inactive accounts, missing coordinates, unavailable pickup fleets, exact-unit mismatches (meals/kg/packs), insufficient capacity, closed operating or collection windows, out-of-range distances, and infeasible deadlines. Only qualifying NGOs are ranked—returning up to three, or fewer if fewer qualify.",
  },
  {
    q: "What role does AI (Gemini / Groq) play in AnnYojak?",
    a: "Deterministic Python rules always run first and remain authoritative. Optional AI only assists with draft note parsing (strictly validated against enums, never auto-submitted) and plain-language match summaries using zero PII—no emails, phone numbers, org names, or IDs are transmitted. If keys fail or time out, deterministic fallbacks keep everything working.",
  },
  {
    q: "Are distances and pickup estimates live Google Maps ETAs?",
    a: "No. Distances use Haversine straight-line calculation and pickup feasibility uses a configurable average urban speed plus handling buffer. They are clearly labeled as planning estimates so NGOs never rely on unverified live routing claims.",
  },
  {
    q: "How are expired food batches and privacy handled?",
    a: "Expired batches are automatically transitioned to EXPIRED on read or action, open offers expire immediately, and edits, matching, and new offers are blocked server-side with HTTP 409 Conflict. Private phone numbers, emails, and credentials are never exposed on the public landing page, Live Rescue Map, or CSV exports.",
  },
];

const MATCH_PREVIEW_TABS = {
  Distance: { label: "0.5 km away", score: "95.8", note: "Within 12 km radius" },
  Capacity: { label: "150 / 200 meals", score: "80.0", note: "Exact unit fit" },
  Hours: { label: "Open until 22:00", score: "91.4", note: "Pickup fleet active" },
};

const PLATFORM_LINKS = [
  { label: "Donor Dashboard", desc: "List & prioritize surplus batches", to: "/donor" },
  { label: "Recipient Inbox", desc: "Accept offers & manage capacity", to: "/recipient" },
  { label: "Live Rescue Map", desc: "Privacy-safe Leaflet coordinates", to: "/map" },
  { label: "Food Rescue Chain", desc: "Timestamped lifecycle timeline", to: "/tracking" },
];

const RESOURCE_LINKS = [
  { label: "How It Works", desc: "3-step redistribution workflow", href: "#how-it-works" },
  { label: "Capabilities", desc: "Deterministic matching & urgency", href: "#features" },
  { label: "Workspaces", desc: "Donor, NGO & Admin portals", href: "#roles" },
  { label: "FAQ & Rules", desc: "Privacy, AI & safety disclaimers", href: "#faq" },
];

export function LandingPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMatchTab, setActiveMatchTab] = useState("Distance");
  const [activeSpotlight, setActiveSpotlight] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [ctaEmail, setCtaEmail] = useState("");
  const navRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSpotlight((prev) => (prev + 1) % DEMO_SPOTLIGHTS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!openDropdown) return;
    function onPointerDown(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpenDropdown(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openDropdown]);

  const spotlight = DEMO_SPOTLIGHTS[activeSpotlight];
  const matchTabMeta = MATCH_PREVIEW_TABS[activeMatchTab];

  const steps = [
    {
      number: "01",
      title: t("landing.step1Title"),
      description: t("landing.step1Desc"),
      icon: Store,
    },
    {
      number: "02",
      title: t("landing.step2Title"),
      description: t("landing.step2Desc"),
      icon: SlidersHorizontal,
    },
    {
      number: "03",
      title: t("landing.step3Title"),
      description: t("landing.step3Desc"),
      icon: Route,
    },
  ];

  const roleCards = [
    {
      role: ROLES.DONOR,
      badge: null,
      featured: false,
      title: "Donor",
      subtitle: "Restaurants, bakeries & caterers",
      metricLabel: "SURPLUS",
      metricValue: "Free",
      cta: "Enter Donor Workspace",
      features: [
        "Publish batches with UTC-validated deadlines",
        "Optional AI quick-fill draft (never auto-submits)",
        "Interactive Leaflet pickup location pin picker",
        "Deterministic 0–100 urgency score & countdown",
        "Ranked NGO recommendations with exclusions",
      ],
    },
    {
      role: ROLES.RECIPIENT,
      badge: "CORE RESCUE HUB",
      featured: true,
      title: "Recipient NGO",
      subtitle: "Shelters, food banks & community kitchens",
      metricLabel: "MATCHED",
      metricValue: "Top 3",
      cta: "Enter Recipient Workspace",
      features: [
        "Urgency-sorted incoming surplus offer inbox",
        "Atomic accept & decline with reason logging",
        "Live capacity, unit & pickup-window controls",
        "Forward-only Collected → Delivered updates",
        "Exact-unit filtering (meals, kg, packs)",
      ],
    },
    {
      role: ROLES.ADMIN,
      badge: null,
      featured: false,
      title: "Coordinator",
      subtitle: "Platform oversight & impact audits",
      metricLabel: "REPORTS",
      metricValue: "Live",
      cta: "Enter Admin Workspace",
      features: [
        "Live Recharts status & urgency aggregates",
        "Formula-safe UTF-8 CSV impact exports",
        "Activate/deactivate Donor & NGO accounts",
        "Privacy-safe map & system diagnostics",
        "Timestamped rescue event audit feed",
      ],
    },
  ];

  const handleCtaSubmit = (event) => {
    event.preventDefault();
    const trimmed = ctaEmail.trim();
    const target = trimmed
      ? `/login?mode=register&email=${encodeURIComponent(trimmed)}`
      : "/login?mode=register";
    navigate(target);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10000] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-frame"
      >
        Skip to main content
      </a>

      {/* Signature 10px viewport bezel & 4 concave SVG corner fillets (>850px) */}
      <ViewportFrame />

      {/* Floating Notch Header */}
      <header className="fixed inset-x-0 top-0 z-50 flex justify-center min-[851px]:top-2.5">
        <div
          className="relative w-full max-w-5xl rounded-b-4xl bg-frame px-5 shadow-notch transition-all min-[851px]:max-w-[min(64rem,calc(100%-3rem))] max-[1200px]:min-[851px]:max-w-2xl"
        >
          <div className="flex h-[72px] items-center justify-between gap-3 min-[851px]:h-20">
            <Link to="/" className="shrink-0 rounded-lg">
              <BrandLogo size="sm" hideWordmarkOnCompact />
            </Link>

            {/* Desktop navigation */}
            <nav
              ref={navRef}
              aria-label="Landing navigation"
              className="hidden items-center gap-1 min-[851px]:flex"
            >
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown((prev) => (prev === "platform" ? null : "platform"))
                  }
                  aria-expanded={openDropdown === "platform"}
                  className="inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-muted hover:text-ink max-[1200px]:px-3"
                >
                  {t("nav.platform")}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      openDropdown === "platform" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openDropdown === "platform" && (
                  <div className="absolute left-0 top-full mt-3 w-72 rounded-2xl border border-border bg-frame p-2 shadow-notch">
                    {PLATFORM_LINKS.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setOpenDropdown(null)}
                        className="block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-muted"
                      >
                        <p className="text-sm font-semibold text-ink">{item.label}</p>
                        <p className="text-xs text-ink-muted">{item.desc}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown((prev) => (prev === "resources" ? null : "resources"))
                  }
                  aria-expanded={openDropdown === "resources"}
                  className="inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-muted hover:text-ink max-[1200px]:px-3"
                >
                  {t("nav.resources")}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      openDropdown === "resources" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openDropdown === "resources" && (
                  <div className="absolute left-0 top-full mt-3 w-72 rounded-2xl border border-border bg-frame p-2 shadow-notch">
                    {RESOURCE_LINKS.map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpenDropdown(null)}
                        className="block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-muted"
                      >
                        <p className="text-sm font-semibold text-ink">{item.label}</p>
                        <p className="text-xs text-ink-muted">{item.desc}</p>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <a
                href="#roles"
                className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-muted hover:text-ink max-[1200px]:px-3"
              >
                {t("nav.workspaces")}
              </a>
            </nav>

            {/* Right desktop controls */}
            <div className="hidden items-center gap-2 min-[851px]:flex">
              <LanguageSwitcher className="hidden lg:inline-flex" />
              <Link to="/login" className="btn-ghost text-sm">
                {t("common.signIn")}
              </Link>
              <SplitCtaButton to={`/login?role=${ROLES.DONOR}`}>
                {t("common.donateFood")}
              </SplitCtaButton>
            </div>

            {/* Mobile 2-bar menu trigger (<=850px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-muted min-[851px]:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Mobile inline accordion drawer inside rounded-bottom header */}
          {mobileMenuOpen && (
            <div className="border-t border-border pb-6 pt-3 min-[851px]:hidden">
              <div className="mb-3 flex justify-start">
                <LanguageSwitcher />
              </div>
              <div className="divide-y divide-border text-sm">
                <a
                  href="#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-3 font-medium text-ink"
                >
                  {t("nav.howItWorks")}
                </a>
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-3 font-medium text-ink"
                >
                  {t("nav.capabilities")}
                </a>
                <a
                  href="#roles"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-3 font-medium text-ink"
                >
                  {t("nav.workspaces")}
                </a>
                <a
                  href="#faq"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-3 font-medium text-ink"
                >
                  FAQ
                </a>
                <Link
                  to="/map"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-3 font-medium text-ink"
                >
                  {t("nav.rescueMap")}
                </Link>
                <Link
                  to="/tracking"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-3 font-medium text-ink"
                >
                  {t("nav.rescueChain")}
                </Link>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-secondary flex-1 justify-center text-sm"
                >
                  {t("common.signIn")}
                </Link>
                <SplitCtaButton
                  to={`/login?role=${ROLES.DONOR}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1"
                >
                  {t("common.donateFood")}
                </SplitCtaButton>
              </div>
            </div>
          )}
        </div>
      </header>

      <main id="main-content" className="min-[851px]:px-2.5 min-[851px]:pt-2.5">
        {/* ==================== HERO BAND (forced light scheme over halftone hills) ==================== */}
        <section className="scheme-light relative overflow-hidden bg-[#eef4f2] pt-32 sm:pt-36 lg:pt-40">
          {/* Atmospheric halftone rolling-hills artwork */}
          <img
            src={heroHills}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
          />
          <div
            aria-hidden="true"
            className="bg-halftone-dots pointer-events-none absolute inset-0 opacity-40"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-[#edf3f3] via-[#edf3f3]/75 to-transparent"
          />

          <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start text-left min-[851px]:items-center min-[851px]:text-center">
              <span className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-neutral-900 backdrop-blur sm:text-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#65931b]" aria-hidden="true" />
                {t("landing.badge")}
              </span>

              <h1 className="mt-6 max-w-4xl text-5xl font-medium leading-[1.08] tracking-[-0.03em] text-black sm:text-6xl min-[851px]:text-7xl lg:text-[88px]">
                {t("landing.heroLead")}{" "}
                <span className="font-serif font-normal italic text-[#65931b]">
                  {t("landing.heroAccent")}
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-7 text-neutral-700 sm:text-lg">
                {t("landing.heroSubtitle")}
              </p>

              <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                <SplitCtaButton
                  to={`/login?role=${ROLES.DONOR}`}
                  size="lg"
                  forceLight
                  fullWidthMobile
                >
                  {t("landing.ctaPrimary")}
                </SplitCtaButton>
                <a
                  href="#how-it-works"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-black/15 bg-white/85 px-6 text-[15px] font-medium text-neutral-900 backdrop-blur transition-colors hover:bg-white"
                >
                  {t("landing.ctaSecondary")}
                </a>
              </div>

              <p className="mt-5 max-w-xl text-xs leading-5 text-neutral-700/85">
                {t("brand.tagline")} {t("common.urgencyDisclaimer")}
              </p>
            </div>

            {/* Crisp Interactive-Looking Dashboard Preview dissolving into lime hills */}
            <div className="relative mx-auto mt-12 max-w-5xl sm:mt-16">
              <div className="overflow-hidden rounded-t-3xl border border-b-0 border-black/10 bg-white/95 shadow-2xl backdrop-blur">
                {/* Browser chrome bar */}
                <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50 px-3 py-2.5 sm:px-4">
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
                  </div>
                  <span className="hidden min-w-0 truncate rounded-full bg-white px-3 py-0.5 font-mono text-[11px] text-neutral-500 ring-1 ring-neutral-200 sm:inline-block">
                    annyojak.vercel.app/donor/preview
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#e8f5c8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-900">
                    Sample Preview
                  </span>
                </div>

                {/* Inner preview workspace grid */}
                <div className="grid grid-cols-1 gap-5 p-5 sm:p-7 md:grid-cols-12">
                  <div className="space-y-4 md:col-span-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                          Batch #DEMO-100
                        </p>
                        <h2 className="mt-1 text-lg font-semibold text-neutral-950">
                          Cooked Veg Biryani Trays
                        </h2>
                        <p className="text-xs text-neutral-600">
                          100 meals · Hot-held (63°C) · FC Road, Pune
                        </p>
                      </div>
                      <UrgencyBadge level="HIGH" score={68} />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "Window", val: "6h" },
                        { label: "Remaining", val: "2h 10m" },
                        { label: "Eligible", val: "2 NGOs" },
                      ].map((m) => (
                        <div
                          key={m.label}
                          className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5"
                        >
                          <p className="font-mono text-[9px] uppercase text-neutral-500">
                            {m.label}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-neutral-950">{m.val}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <StatusBadge status="AVAILABLE" />
                      <StatusBadge status="OFFERED" />
                      <StatusBadge status="ACCEPTED" />
                      <StatusBadge status="DELIVERED" />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 md:col-span-7">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-neutral-950">
                        #1 Aasha Community Kitchen (Demo)
                      </p>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-[#a8d946] px-2.5 py-0.5 font-mono text-xs font-bold text-neutral-950">
                        89.2 / 100
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-600">
                      0.5 km away (est.) · 150 meals available · Open until 22:00 IST
                    </p>
                    <div className="mt-4 space-y-2.5">
                      {[
                        { label: "Distance (35%)", pct: 96 },
                        { label: "Capacity Fit (30%)", pct: 80 },
                        { label: "Time Feasibility (25%)", pct: 88 },
                        { label: "Availability (10%)", pct: 92 },
                      ].map((bar) => (
                        <div key={bar.label} className="space-y-1">
                          <div className="flex justify-between font-mono text-[10px] text-neutral-600">
                            <span>{bar.label}</span>
                            <span>{bar.pct}</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200">
                            <div
                              className="h-full rounded-full bg-[#171717]"
                              style={{ width: `${bar.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              {/* Smooth bottom fade dissolving mockup into hills */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#6e8a38]/55 via-[#a8d946]/20 to-transparent"
              />
            </div>

            {/* Bottom Infinite Monochrome Logo Marquee */}
            <div className="relative overflow-hidden py-8">
              <div className="marquee-track flex w-max items-center gap-12 animate-marquee">
                {[...MARQUEE_ORGS, ...MARQUEE_ORGS].map((org, idx) => (
                  <span
                    key={`${org}-${idx}`}
                    className="whitespace-nowrap text-sm font-semibold tracking-tight text-white/90 drop-shadow-sm sm:text-base"
                  >
                    {org}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ==================== SCROLL-REVEAL STATEMENT ==================== */}
        <section className="bg-canvas py-20 sm:py-28">
          <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
            <p className="mb-5 font-mono text-xs font-medium uppercase tracking-widest text-ink-muted">
              PS 08 · Perishable Surplus Redistribution
            </p>
            <ScrollRevealText
              text="Food rescue fails when kitchens guess who can take surplus before it spoils. AnnYojak pairs deterministic urgency scoring with capacity, hours, and distance matching so every edible batch reaches the right shelter in time."
              className="max-w-4xl text-3xl font-medium leading-[1.28] tracking-[-0.025em] text-ink sm:text-4xl lg:text-[46px]"
            />
          </div>
        </section>

        {/* ==================== ASYMMETRIC 2-ROW BENTO GRID ==================== */}
        <section id="features" className="bg-canvas pb-20 sm:pb-28">
          <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
            <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-3xl font-semibold tracking-[-0.025em] text-ink sm:text-4xl">
                  {t("landing.featuresTitle")}
                </h2>
                <p className="mt-2 max-w-xl text-sm text-ink-muted sm:text-base">
                  {t("landing.featuresSubtitle")}
                </p>
              </div>
              <span className="inline-flex w-fit items-center rounded-full border border-border bg-frame px-3 py-1 font-mono text-[11px] font-medium text-ink-muted">
                Illustrative UI Preview
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* TALL LEFT CARD — Electric Lime (#a8d946) */}
              <article className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-card-primary p-7 pb-0 text-neutral-950 lg:col-span-5 lg:row-span-2 sm:p-8 sm:pb-0">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 text-accent-lime">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-3xl font-medium leading-[1.15] tracking-tight sm:text-4xl">
                    Smart Urgency Scoring for Every Batch
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-neutral-800 sm:text-[15px]">
                    Deterministic 0–100 priority bands driven by remaining safe time, category
                    windows, and storage multipliers.
                  </p>
                </div>

                {/* Bottom-cropped phone mockup */}
                <div className="phone-screen mx-auto mt-10 w-full max-w-[270px] rounded-t-[36px] border-[6px] border-b-0 border-neutral-950 bg-[#f5f5f5] px-4 pb-6 pt-3 shadow-2xl">
                  <div className="mx-auto mb-5 h-5 w-20 rounded-full bg-neutral-950" aria-hidden="true" />
                  <p className="text-center text-xs font-medium text-neutral-500">
                    Your batch is prioritized
                  </p>
                  <p className="mt-0.5 text-center text-base font-bold text-neutral-950">
                    HIGH Urgency · 68/100
                  </p>
                  <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#a8d946] via-[#a8d946]/85 to-[#d9f19c] p-4 text-neutral-950 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-neutral-950/10 px-2 py-0.5 font-mono text-[10px] font-semibold">
                        HOT_HELD
                      </span>
                      <span className="font-mono text-[10px] font-semibold">63°C</span>
                    </div>
                    <p className="mt-3 text-sm font-bold">Veg Biryani Trays</p>
                    <p className="text-xs text-neutral-800">100 meals · FC Road</p>
                    <div className="mt-4 flex items-center justify-between border-t border-neutral-950/10 pt-2.5 font-mono text-[10px] text-neutral-800">
                      <span>COOKED</span>
                      <span>2h 10m LEFT</span>
                    </div>
                  </div>
                </div>
              </article>

              {/* TOP RIGHT WIDE CARD — Secondary Sage/Olive */}
              <article className="relative overflow-hidden rounded-3xl bg-card-secondary p-7 text-card-fg lg:col-span-7 sm:p-8">
                <div className="grid grid-cols-1 items-center gap-8 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent-lime text-neutral-950">
                      <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-3xl font-medium leading-[1.15] tracking-tight">
                      Dynamic NGO Matching
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-card-fg-muted">
                      Filter inactive, full, closed, and wrong-unit orgs first—then rank up to
                      three eligible recipients with transparent score bars.
                    </p>
                  </div>

                  {/* Mini phone mockup over subtle concentric radar rings */}
                  <div className="relative flex justify-center sm:col-span-6">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 m-auto h-56 w-56 rounded-full border border-current opacity-10"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 m-auto h-40 w-40 rounded-full border border-current opacity-15"
                    />
                    <div className="phone-screen relative w-full max-w-[240px] rounded-2xl border border-black/10 bg-[#f5f5f5] p-3.5 text-neutral-900 shadow-lg">
                      <div className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-neutral-500 ring-1 ring-neutral-200">
                        <Search className="h-3 w-3" aria-hidden="true" />
                        <span>Search eligible NGOs...</span>
                      </div>
                      <p className="mt-2.5 font-mono text-[10px] font-semibold text-neutral-500">
                        3 QUALIFIED · LIVE
                      </p>
                      <div className="mt-2 flex gap-1">
                        {Object.keys(MATCH_PREVIEW_TABS).map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveMatchTab(tab)}
                            className={`flex-1 rounded-full px-2 py-1 text-[10px] font-semibold transition-colors ${
                              activeMatchTab === tab
                                ? "bg-[#a8d946] text-neutral-950"
                                : "bg-white text-neutral-600 ring-1 ring-neutral-200"
                            }`}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 rounded-xl bg-neutral-950 p-3 text-white">
                        <div className="flex items-center justify-between text-[10px] text-neutral-400">
                          <span>Top #1 Match</span>
                          <span className="font-mono text-[#a8d946]">✓ {matchTabMeta.score}</span>
                        </div>
                        <p className="mt-1 text-xs font-semibold">{matchTabMeta.label}</p>
                        <p className="text-[10px] text-neutral-400">{matchTabMeta.note}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              {/* BOTTOM MIDDLE CARD — Secondary Sage/Olive (Demo Snapshot) */}
              <article className="flex flex-col justify-between rounded-3xl bg-card-secondary p-7 text-card-fg lg:col-span-3">
                <div className="text-center">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-card-fg-muted">
                    {t("landing.demoValuesBadge")}
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight">
                    10 <span className="text-lg font-medium text-card-fg-muted">NGOs</span>
                  </p>
                  <div className="mt-4 flex items-center justify-center -space-x-2">
                    {["AK", "SA", "SF", "NR"].map((init) => (
                      <span
                        key={init}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-card-secondary bg-neutral-900 text-[10px] font-bold text-white"
                      >
                        {init}
                      </span>
                    ))}
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-card-secondary bg-accent-lime text-[10px] font-bold text-neutral-950">
                      +6
                    </span>
                  </div>
                  <p className="mt-4 text-xs text-card-fg-muted">
                    4 weighted dimensions · Up to 3 ranked
                  </p>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2 border-t border-current/10 pt-4 text-center">
                  <div>
                    <p className="font-mono text-[10px] text-card-fg-muted">MEALS DEMO</p>
                    <p className="text-sm font-bold">{LANDING_DEMO_METRICS[0].value}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] text-card-fg-muted">TESTS PASS</p>
                    <p className="text-sm font-bold">43 + 18</p>
                  </div>
                </div>
              </article>

              {/* BOTTOM RIGHT CARD — Electric Lime (#a8d946) */}
              <article className="flex flex-col justify-between rounded-3xl bg-card-primary p-7 text-neutral-950 lg:col-span-4">
                <div>
                  <h3 className="text-2xl font-medium leading-tight tracking-tight sm:text-3xl">
                    Built for Accountability
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-neutral-800">
                    Deterministic guardrails protect food safety workflows and donor/NGO privacy.
                  </p>
                </div>
                <div className="mt-6 space-y-2.5">
                  <div className="flex items-center justify-between rounded-2xl bg-neutral-950 px-4 py-3 text-white">
                    <span className="flex items-center gap-2 text-xs font-medium">
                      <ShieldCheck className="h-4 w-4 text-[#a8d946]" aria-hidden="true" />
                      Auto-Expiry Lock
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#a8d946]">
                      HTTP 409
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-neutral-950 px-4 py-3 text-white">
                    <span className="flex items-center gap-2 text-xs font-medium">
                      <Lock className="h-4 w-4 text-[#a8d946]" aria-hidden="true" />
                      Zero-PII AI Assist
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#a8d946]">
                      Fallback OK
                    </span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ==================== SPOTLIGHT / TESTIMONIALS BAND (bg-frame) ==================== */}
        <section className="rounded-t-[32px] bg-frame py-20 sm:py-28">
          <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="max-w-xl text-4xl font-medium leading-[1.1] tracking-[-0.025em] text-ink sm:text-5xl lg:text-6xl">
                {t("landing.spotlightTitle")}
              </h2>
              <span className="rounded-full border border-border bg-canvas px-3 py-1 font-mono text-[11px] font-medium text-ink-muted">
                Fictional Demo Scenarios
              </span>
            </div>

            <div className="mt-12 grid grid-cols-1 items-center gap-10 md:grid-cols-12">
              <div className="flex items-center gap-3 md:col-span-5" role="tablist" aria-label="Spotlight organizations">
                {DEMO_SPOTLIGHTS.map((item, idx) => {
                  const active = idx === activeSpotlight;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveSpotlight(idx)}
                      title={item.name}
                      className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-transform sm:h-16 sm:w-16 ${
                        active ? "scale-110" : "opacity-80 hover:opacity-100"
                      }`}
                    >
                      {active && (
                        <svg
                          key={`ring-${spotlight.id}`}
                          className="pointer-events-none absolute -inset-1 h-[calc(100%+8px)] w-[calc(100%+8px)] -rotate-90"
                          viewBox="0 0 64 64"
                          aria-hidden="true"
                        >
                          <circle
                            cx="32"
                            cy="32"
                            r="28"
                            fill="none"
                            stroke="var(--border)"
                            strokeWidth="2.5"
                          />
                          <circle
                            cx="32"
                            cy="32"
                            r="28"
                            fill="none"
                            stroke="#a8d946"
                            strokeWidth="2.5"
                            strokeDasharray="176"
                            strokeDashoffset="0"
                            className="animate-ring-progress"
                          />
                        </svg>
                      )}
                      <span
                        className={`flex h-full w-full items-center justify-center rounded-full text-sm font-bold ${
                          active
                            ? "bg-ink text-frame"
                            : "bg-muted text-ink-muted ring-1 ring-border"
                        }`}
                      >
                        {item.initials}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-7" aria-live="polite">
                <blockquote className="text-xl font-medium leading-relaxed tracking-tight text-ink sm:text-2xl">
                  “{spotlight.quote}”
                </blockquote>
                <p className="mt-5 text-sm font-semibold text-ink">{spotlight.name}</p>
                <p className="text-xs text-ink-muted">{spotlight.role}</p>
              </div>
            </div>

            <div className="mt-14 grid grid-cols-2 gap-6 border-t border-border pt-10 sm:grid-cols-4">
              {DEMO_SPOTLIGHTS.map((item, idx) => (
                <button
                  key={`logo-${item.id}`}
                  type="button"
                  onClick={() => setActiveSpotlight(idx)}
                  className={`text-left text-base font-semibold tracking-tight transition-opacity sm:text-lg ${
                    idx === activeSpotlight
                      ? "text-ink opacity-100"
                      : "text-ink-muted opacity-60 hover:opacity-90"
                  }`}
                >
                  {item.orgShort}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== HOW IT WORKS TIMELINE (rounded-t inside bg-frame) ==================== */}
        <div className="bg-frame">
          <section
            id="how-it-works"
            className="rounded-t-[32px] bg-canvas py-20 sm:py-28"
          >
            <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
              <HowItWorksTimeline
                title={t("landing.stepsTitle")}
                subtitle={t("landing.stepsSubtitle")}
                ctaLabel={t("landing.ctaPrimary")}
                ctaTo={`/login?role=${ROLES.DONOR}`}
                steps={steps}
              />
            </div>
          </section>
        </div>

        {/* ==================== 3-CARD WORKSPACES (mirrors Pricing 3-card band) ==================== */}
        <section id="roles" className="bg-canvas py-20 sm:py-28">
          <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs font-medium uppercase tracking-widest text-ink-muted">
                {t("nav.workspaces")}
              </p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.025em] text-ink sm:text-5xl">
                {t("landing.rolesTitle")}
              </h2>
              <p className="mt-3 text-base text-ink-muted">{t("landing.rolesSubtitle")}</p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
              {roleCards.map((card) => (
                <article
                  key={card.role}
                  className={`relative flex flex-col justify-between rounded-2xl bg-frame p-7 ${
                    card.featured
                      ? "border-2 border-accent-lime"
                      : "border border-border/60"
                  }`}
                >
                  {card.badge && (
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-accent-lime px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black/80">
                      {card.badge}
                    </span>
                  )}

                  <div>
                    <h3 className="text-xl font-semibold tracking-tight text-ink">
                      {card.title}
                    </h3>
                    <p className="mt-1 min-h-[2.5rem] text-sm text-ink-muted">{card.subtitle}</p>

                    <div className="mt-6 flex items-baseline gap-2">
                      <span className="text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        {card.metricValue}
                      </span>
                      <span className="font-mono text-xs uppercase text-ink-muted">
                        / {card.metricLabel}
                      </span>
                    </div>

                    <Link
                      to={`/login?role=${card.role}`}
                      className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                        card.featured
                          ? "bg-ink text-frame hover:opacity-90"
                          : "bg-muted text-ink hover:bg-border/70"
                      }`}
                    >
                      {card.cta}
                    </Link>

                    <p className="mt-7 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Includes:
                    </p>
                    <ul className="mt-3 space-y-2.5 text-sm text-ink">
                      {card.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#5d8c18] dark:text-accent-lime"
                            aria-hidden="true"
                          />
                          <span className="leading-5">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== FAQ ACCORDION ==================== */}
        <section id="faq" className="bg-canvas pb-20 pt-8 sm:pb-28">
          <div className="mx-auto max-w-3xl px-5 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="font-mono text-xs font-medium uppercase tracking-widest text-ink-muted">
                Frequently Asked Questions
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-ink sm:text-5xl">
                {t("landing.faqTitle")}
              </h2>
              <p className="mt-3 text-sm text-ink-muted sm:text-base">
                Honest answers on matching rules, optional AI, privacy, and disclaimers.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link to={`/login?role=${ROLES.DONOR}`} className="btn-primary px-6 py-3">
                  Get Started
                </Link>
                <Link to="/login?mode=register" className="btn-secondary px-6 py-3">
                  Create Account
                </Link>
              </div>
            </div>

            <div className="mt-12 space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="overflow-hidden rounded-2xl bg-frame">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-base font-medium text-ink transition-colors hover:bg-muted/40"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-ink" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm leading-6 text-ink-muted">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== FLOATING CTA BANNER STRADDLING LIME FOOTER ==================== */}
        <div className="relative z-10 bg-canvas">
          <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
            <div className="scheme-light relative -mb-24 overflow-hidden rounded-3xl px-6 py-16 text-center shadow-2xl sm:px-12 sm:py-20">
              <img
                src={heroHills}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover object-center blur-md"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-white/45"
              />

              <div className="relative z-10 mx-auto max-w-2xl">
                <h2 className="text-3xl font-medium leading-[1.08] tracking-[-0.025em] text-black sm:text-5xl lg:text-6xl">
                  {t("landing.ctaBannerTitle")}
                </h2>
                <p className="mt-4 text-sm text-neutral-800 sm:text-base">
                  Register a Donor kitchen or Recipient NGO in minutes — active immediately with
                  zero credit card required.
                </p>

                <form
                  onSubmit={handleCtaSubmit}
                  className="mx-auto mt-8 flex max-w-md flex-col gap-2.5 rounded-xl bg-[#f5f5f5] p-2.5 shadow-lg sm:flex-row sm:items-center sm:p-1.5"
                >
                  <div className="flex flex-1 items-center gap-2 px-2.5 py-1.5">
                    <Mail className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
                    <input
                      id="cta-register-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={ctaEmail}
                      onChange={(e) => setCtaEmail(e.target.value)}
                      placeholder="Enter your org email"
                      aria-label="Organization email to start sign up"
                      className="w-full bg-transparent text-sm text-neutral-950 placeholder:text-neutral-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ==================== FULL-BLEED ELECTRIC LIME FOOTER ==================== */}
      <footer className="relative rounded-t-[32px] bg-accent-lime pb-20 pt-36 text-neutral-950 sm:pb-12 min-[851px]:mx-2.5 min-[851px]:mb-2.5">
        <div className="mx-auto max-w-5xl px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandLogo size="md" darkOnLime showTagline />
              <p className="mt-4 max-w-sm text-xs leading-5 text-neutral-900/75">
                Planning indicators are not food-safety certification or live routing ETAs. All
                seed and preview records represent fictional demo organizations in Pune.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-6 md:col-span-7">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900/50">
                  Workspaces
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm font-medium">
                  <li>
                    <Link to={`/login?role=${ROLES.DONOR}`} className="hover:underline">
                      Donor
                    </Link>
                  </li>
                  <li>
                    <Link to={`/login?role=${ROLES.RECIPIENT}`} className="hover:underline">
                      Recipient NGO
                    </Link>
                  </li>
                  <li>
                    <Link to={`/login?role=${ROLES.ADMIN}`} className="hover:underline">
                      Coordinator
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900/50">
                  Platform
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm font-medium">
                  <li>
                    <Link to="/map" className="hover:underline">
                      Rescue Map
                    </Link>
                  </li>
                  <li>
                    <Link to="/tracking" className="hover:underline">
                      Rescue Chain
                    </Link>
                  </li>
                  <li>
                    <Link to="/login?mode=register" className="hover:underline">
                      Sign Up
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900/50">
                  Project
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm font-medium">
                  <li>
                    <a href="#how-it-works" className="hover:underline">
                      How It Works
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="hover:underline">
                      FAQ
                    </a>
                  </li>
                  <li>
                    <span className="inline-flex items-center gap-1 text-neutral-900/75">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      Pune Demo
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 border-t border-neutral-950/15 pt-6 text-center text-xs font-medium text-neutral-900/70">
            © 2026 AnnYojak · Vibe A Thon PS 08. All rights reserved.
          </div>
        </div>
      </footer>

      <ThemeToggle floating />
    </div>
  );
}
