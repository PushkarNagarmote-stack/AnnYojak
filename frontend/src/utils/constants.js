export const APP_NAME = "AnnYojak";
export const APP_TAGLINE = "Rescuing Food. Connecting Communities. Reducing Waste.";
export const IS_DEMO_MODE = String(import.meta.env.VITE_DEMO_MODE ?? "true").toLowerCase() === "true";

export const ROLES = {
  DONOR: "DONOR",
  RECIPIENT: "RECIPIENT",
  ADMIN: "ADMIN",
};

export const ROLE_META = {
  [ROLES.DONOR]: {
    key: ROLES.DONOR,
    label: "Donor",
    orgType: "Restaurant / Food Business",
    homePath: "/donor",
    sampleOrg: "Spice Courtyard Kitchen (Demo)",
    sampleName: "Aarav Kulkarni",
    description: "Publish surplus batches, review urgency indicators, match with eligible NGOs, and track handoffs.",
  },
  [ROLES.RECIPIENT]: {
    key: ROLES.RECIPIENT,
    label: "Recipient",
    orgType: "NGO / Shelter / Food Bank",
    homePath: "/recipient",
    sampleOrg: "Aasha Community Kitchen (Demo)",
    sampleName: "Meera Deshmukh",
    description: "Maintain capacity and collection windows, review urgent incoming offers, and update pickup/delivery.",
  },
  [ROLES.ADMIN]: {
    key: ROLES.ADMIN,
    label: "Admin",
    orgType: "Platform Coordinator",
    homePath: "/admin",
    sampleOrg: "AnnYojak Coordination Desk (Demo)",
    sampleName: "Rohan Joshi",
    description: "Oversee active, urgent, expired, and completed rescues, organization readiness, and audit events.",
  },
};

export const BATCH_STATUS_META = {
  DRAFT: { label: "Draft", className: "bg-stone-100 text-stone-700 ring-stone-300" },
  AVAILABLE: { label: "Available", className: "bg-forest-50 text-forest-900 ring-forest-700/20" },
  OFFERED: { label: "Offered", className: "bg-amber-50 text-amber-900 ring-amber-600/25" },
  ACCEPTED: { label: "Accepted", className: "bg-emerald-50 text-emerald-900 ring-emerald-600/25" },
  COLLECTED: { label: "Collected", className: "bg-sky-50 text-sky-900 ring-sky-600/25" },
  DELIVERED: { label: "Delivered", className: "bg-forest-100 text-forest-900 ring-forest-700/30" },
  DECLINED: { label: "Declined", className: "bg-stone-100 text-stone-700 ring-stone-300" },
  CANCELLED: { label: "Cancelled", className: "bg-stone-200 text-stone-800 ring-stone-400" },
  EXPIRED: { label: "Expired", className: "bg-red-50 text-red-900 ring-red-700/25" },
};

export const URGENCY_META = {
  LOW: { label: "Low", className: "bg-forest-50 text-forest-900 ring-forest-700/20", dotClass: "bg-leaf-600" },
  MEDIUM: { label: "Medium", className: "bg-amber-50 text-amber-900 ring-amber-600/25", dotClass: "bg-urgency-amber" },
  HIGH: { label: "High", className: "bg-orange-50 text-orange-900 ring-orange-600/30", dotClass: "bg-urgency-orange" },
  CRITICAL: { label: "Critical", className: "bg-red-50 text-red-900 ring-red-700/30", dotClass: "bg-urgency-red" },
  EXPIRED: { label: "Expired", className: "bg-red-100 text-red-950 ring-red-800/40", dotClass: "bg-red-900" },
};

export const NAV_ITEMS_BY_ROLE = {
  [ROLES.DONOR]: [
    { to: "/donor", label: "Overview", labelKey: "nav.overview", icon: "LayoutDashboard", end: true },
    { to: "/donor/batches/new", label: "New Surplus Batch", labelKey: "nav.newBatch", shortLabelKey: "nav.newBatchShort", icon: "PlusCircle" },
    { to: "/map", label: "Rescue Map", labelKey: "nav.rescueMap", icon: "MapPin" },
    { to: "/tracking", label: "Rescue Chain", labelKey: "nav.rescueChain", icon: "Route" },
  ],
  [ROLES.RECIPIENT]: [
    { to: "/recipient", label: "Overview", labelKey: "nav.overview", icon: "LayoutDashboard", end: true },
    { to: "/recipient/offers", label: "Incoming Offers", labelKey: "nav.incomingOffers", icon: "Inbox" },
    { to: "/recipient/profile", label: "Capacity & Hours", labelKey: "nav.capacityHours", icon: "SlidersHorizontal" },
    { to: "/map", label: "Rescue Map", labelKey: "nav.rescueMap", icon: "MapPin" },
    { to: "/tracking", label: "Rescue Chain", labelKey: "nav.rescueChain", icon: "Route" },
  ],
  [ROLES.ADMIN]: [
    { to: "/admin", label: "Overview", labelKey: "nav.overview", icon: "LayoutDashboard", end: true },
    { to: "/donor", label: "Donor View", labelKey: "nav.donorView", icon: "Store" },
    { to: "/recipient", label: "Recipient View", labelKey: "nav.recipientView", icon: "HandHeart" },
    { to: "/map", label: "Rescue Map", labelKey: "nav.rescueMap", icon: "MapPin" },
    { to: "/tracking", label: "Rescue Chain", labelKey: "nav.rescueChain", icon: "Route" },
  ],
};

// Clearly labelled illustrative landing-page demo metrics (Phase 7 replaces with live backend aggregates).
export const LANDING_DEMO_METRICS = [
  { label: "Meals Listed (Demo)", value: "1,240", note: "Illustrative sample figure" },
  { label: "Partner NGOs (Seed Target)", value: "10", note: "Varied capacity & hours (Pune demo)" },
  { label: "Matching Dimensions", value: "4", note: "Distance, capacity, time, hours" },
  { label: "Top Candidates Ranked", value: "Up to 3", note: "Fewer if fewer qualify" },
];

export const CATEGORY_OPTIONS = [
  { value: "cooked_meals", label: "Cooked Meals" },
  { value: "bakery", label: "Bakery" },
  { value: "dairy", label: "Dairy" },
  { value: "produce", label: "Fresh Produce" },
  { value: "packaged_dry", label: "Packaged Dry" },
];

export const UNIT_OPTIONS = [
  { value: "meals", label: "Meals" },
  { value: "kg", label: "kg" },
  { value: "packs", label: "Packs" },
];

export const STORAGE_OPTIONS = [
  { value: "hot_held", label: "Hot-held" },
  { value: "ambient", label: "Ambient / Room Temp" },
  { value: "chilled", label: "Chilled / Refrigerated" },
  { value: "frozen", label: "Frozen" },
];

export const CATEGORY_LABELS = Object.fromEntries(CATEGORY_OPTIONS.map((o) => [o.value, o.label]));
export const STORAGE_LABELS = Object.fromEntries(STORAGE_OPTIONS.map((o) => [o.value, o.label]));
export const EDITABLE_BATCH_STATUSES = ["DRAFT", "AVAILABLE", "DECLINED"];
