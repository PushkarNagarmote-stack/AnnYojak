# AnnYojak — UI/UX Design Specification

## 1. Direction
Build a modern, trustworthy food-tech SaaS product: warm and human, but clear and operational. Avoid a generic chatbot-first template.

**Brand:** AnnYojak  
**Tagline:** Rescuing Food. Connecting Communities. Reducing Waste.

## 2. Visual identity
- Primary: deep forest green.
- Secondary: fresh leaf green.
- Accent: warm amber/orange for urgency.
- Background: warm off-white/light neutral.
- Surfaces: white cards with subtle borders and restrained shadows.
- Text: dark charcoal with muted secondary grey.
- Critical/expired: accessible red with text labels; never rely on colour alone.

Use shared design tokens, consistent spacing and strong contrast. Provide visible keyboard focus.

## 3. Typography and layout
Use a clean sans-serif such as Inter. Establish clear heading/body hierarchy. Desktop: sidebar + content area. Mobile: compact navigation and stacked cards. Tables must remain usable on small screens.

## 4. Main screens
### Landing page
Hero: “Turn Surplus Food Into Shared Good.” Explain donor-to-NGO matching. Actions: “Donate Surplus Food” and “Explore How It Works”. Show a three-step process and clearly labelled demo impact metrics.

### Sign-in / role entry
Provide donor, recipient and admin access appropriate to the MVP. Show clear validation/errors. Do not expose demo credentials in production.

### Donor dashboard
Cards for Active Batches, Urgent Batches, Accepted Offers and Delivered Quantity. Prominent create-listing action. Batch list shows food, quantity, deadline, urgency, status and actions.

### Create batch
Fields: food name/category, quantity/unit, preparation date/time, storage condition/optional temperature, safe-consumption deadline, pickup address/location, optional image and notes. Show inline validation and urgency preview. Explain donor responsibility for accurate handling/deadline data.

### Matching results
Show batch summary and urgency, then up to three ranked recipient cards. Each includes organization, approximate distance, capacity fit, operating/collection availability, overall score and component explanation. Explain exclusions. Action to send offer.

### Recipient dashboard
Incoming offers sorted by urgency/deadline with permitted batch/donor details. Accept/decline with confirmation. Manage capacity and operating hours.

### Rescue chain
Timeline: `Donor → AnnYojak → NGO → Recipient`. Show status, timestamp, actor and notes. Distinguish planned from confirmed events.

### Live rescue map
Show donor/recipient/active-batch markers, legend, filters and detail panel. Protect private contact information. Do not imply verified route/ETA unless a routing service provides it.

### Admin dashboard
Active, urgent, expired and delivered batches; pending offers; organization capacity/status; recent rescue events. Charts use actual backend/demo data and label demo values.

## 5. Reusable components
AppShell, Sidebar, Header, MobileNav, StatCard, StatusBadge, UrgencyBadge, BatchCard, BatchTable, BatchForm, MatchCard, MatchScoreBreakdown, MapPanel, MapLegend, Timeline, TimelineEvent, EmptyState, LoadingSkeleton, ErrorPanel, ConfirmDialog and Toast.

## 6. Interaction rules
Every visible control must work. Confirm destructive actions. Prevent duplicate submissions. Provide loading and clear success/error feedback. Use accessible labels and keyboard navigation. Store timestamps in UTC and display local time.

## 7. Motion and quality
Use restrained transitions and respect reduced-motion preferences. Prioritize cohesive spacing, alignment, realistic demo data, readable information hierarchy and useful charts over decoration.
