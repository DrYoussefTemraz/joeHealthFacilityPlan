# JoeHealthPlan

A Next.js starter for **healthcare facility master and capital planning**: one
view of site capacity, functional zones and every capital project in a facility
portfolio, from concept through commissioning. It also includes interactive **virtual hospital**, **virtual hotel** and **virtual
university** building planners at `/planner/hospitals`, `/planner/hotels` and
`/planner/universities`.

> This is a starter project with sample data. It does not represent a real
> capital program, budget or approval for any facility.

## Stack

| Piece     | Version / choice                      |
| --------- | ------------------------------------- |
| Framework | Next.js 16 (App Router, Turbopack)    |
| React     | 19                                    |
| Language  | TypeScript (strict)                   |
| Styling   | Tailwind CSS v4                       |
| Linting   | ESLint (`eslint-config-next`)         |
| Testing   | Vitest 4 + jsdom 27 + React Testing Library (Node 20) |
| Caching   | `cacheComponents` enabled (see below) |

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Script          | Purpose                    |
| --------------- | -------------------------- |
| `npm run dev`   | Dev server with hot reload |
| `npm run build` | Production build           |
| `npm run lint`  | ESLint                     |
| `npm test`      | Vitest unit/component suite (no database required) |
| `npm run test:watch` | Vitest in watch mode  |
| `npm run test:coverage` | Vitest with coverage and thresholds |
| `npm run start` | Serve the production build |

## Routes

| Route                   | What it shows                                                                 |
| ----------------------- | ----------------------------------------------------------------------------- |
| `/`                     | Hero and portfolio stats, planning capabilities, facility cards, capital roadmap grouped by phase, CTA |
| `/facilities`           | Every facility as a card, plus a portfolio comparison table                    |
| `/facilities/[slug]`    | One facility: key metrics, capital program with progress, functional zones, service lines |
| `/planner`              | Legacy redirect to `/planner/hospitals`                                      |
| `/planner/hospitals`    | Virtual hospital building planner: add rooms floor by floor, equip them, review utilities, staffing, totals and bill of materials |
| `/planner/hospitals/[section]` | Hospital planner step URL: `site`, `floors`, `rooms`, `staffing`, `fitout` or `review`; unknown sections show the 404 page |
| `/planner/hotels`       | Virtual hotel building planner: the same flow with guest rooms, suites, front-of-house and back-of-house spaces, plus hotel staffing |
| `/planner/hotels/[section]` | Hotel planner step URL (`site` … `review`) |
| `/planner/universities` | Virtual university planner: teaching spaces, labs, libraries and student services, with programme coverage, seats and accessibility |
| `/planner/universities/[section]` | University planner step URL (`site` … `review`) |
| `/contact`              | Planning office details and a placeholder request form                        |

### Route registry, permissions and resilience

Route identities, canonical patterns, navigation metadata and permission keys
live in `src/lib/routes/registry.ts`. Every page, dynamic route, API handler,
Server Action, planner step/summary tab/action and admin entity operation has a
unique ID and permission key; navigation derives its hrefs from the registry.

Planner verticals are siblings with separate prefixes and permission
namespaces (`planner.healthcare.*`, `planner.hospitality.*`,
`planner.universities.*`). Each vertical has its own steps, summary tabs and
actions, so access to the hospital planner never grants a hotel or university
child feature. `/planner` is registered as `planner.legacy` and redirected in
`next.config.ts`.

Each planner has its own visual theme scoped to the workspace: clinical teal
for hospitals, warm terracotta for hotels and academic indigo for universities.
The palettes are token overrides keyed by `data-planner-vertical` in
`src/app/globals.css`, so the shared planner components keep working unchanged
and light/dark mode stays supported. The active planner tab in the site
navigation also adopts the matching accent; the rest of the site header/footer
stays neutral. Exported PDF reports use the matching accent colour.

Planner steps are addressable sections under their vertical:
`/planner/hospitals/site`, `/planner/hospitals/floors`,
`/planner/hospitals/rooms`, `/planner/hospitals/staffing`,
`/planner/hospitals/fitout` and `/planner/hospitals/review` (likewise for
`/planner/hotels` and `/planner/universities`). Clicking the sidebar updates
the URL without a server reload, browser back/forward follows the step history,
and reloading or sharing a section URL opens that step. Legacy hash deep links
such as `#summary` and `#room-<id>` map onto the matching section URL.

`src/lib/routes/access.ts` is the route-access guard (`canAccessRoute`,
`requireRouteAccess`, `filterAccessibleRoutes`). Protected routes deny by
default without a permission context; a supplied permission set supports `*`
and dot-segment wildcards such as `planner.healthcare.*` without crossing
namespaces.

### Users, roles and permissions

Access is controlled by editable role templates plus per-user allow/deny
overrides. The catalogue and resolution engine live in
`src/lib/auth/permissions.ts`; persistence lives in
`src/lib/auth/permission-store.ts`.

- Capabilities are vertical-agnostic. Planner capabilities expand to concrete
  keys per granted vertical (`planner.step.fitout` →
  `planner.healthcare.step.fitout`) for access, step view/edit, rooms, floors,
  staffing, fit-out, summary tabs, save/complete/export actions, action-plan
  edit/export and reserved reviewer comments.
- Super admins edit role templates for `guest`, `planner`, `reviewer` and
  `admin` at `/admin/roles` and reset them to code defaults. `super_admin` is
  always `*`; `admin.users.*` and `admin.roles.*` are super-admin-only and
  cannot be delegated.
- Super admins assign per-user overrides at `/admin/users` (role default,
  allow or deny). Deny wins; planner overrides only apply inside the user's
  granted verticals; pending and suspended accounts only resolve
  `account.read`.
- Guests see public pages only (home, facilities, contact, login/signup).
  `/planner/*` redirects to `/login`; pending/suspended accounts redirect to
  `/pending`.
- Planners only see and edit granted verticals and permitted steps/actions.
  Read-only steps render their real values with a single **View only** badge
  and disabled controls; unpermitted actions are hidden or disabled.
- Admins get the admin dashboard (except users/roles) and the PDF endpoint by
  default, but no planner access unless a super admin grants a vertical plus
  planner capabilities.
- `/account` lists the viewer's effective access and links only to accessible
  planners.

Shared loading skeletons live in `src/components/loading/` and are wrapped by
route `loading.tsx` files. Shared error UI (`ErrorState`, `RouteError`,
`NotFoundState`) backs root, facilities, contact, planner and admin `error.tsx`
boundaries. Unknown public URLs show the public 404; invalid admin entities and
missing saved plans show `app/admin/not-found.tsx` inside the admin shell; the
disabled production admin guard still resolves to the public root 404 without
admin chrome. See `AGENTS.md` for detailed conventions.

## Project structure

```
src/
  app/
    layout.tsx                    Root layout: fonts, metadata, header + footer shell
    page.tsx                      Home
    loading.tsx / error.tsx / not-found.tsx / global-error.tsx  Root resilience boundaries
    facilities/page.tsx           Facility list + comparison table
    facilities/[slug]/page.tsx    Facility plan (generateStaticParams + generateMetadata)
    planner/hospitals/page.tsx    Virtual hospital building planner
    planner/hospitals/[section]/page.tsx  Hospital planner step routes
    planner/hotels/page.tsx       Virtual hotel building planner
    planner/hotels/[section]/page.tsx     Hotel planner step routes
    planner/universities/page.tsx Virtual university building planner
    planner/universities/[section]/page.tsx University planner step routes
    contact/page.tsx              Contact
    contact/actions.ts            Server Action: validate + save review requests
    globals.css                   Design tokens (light + dark) and base styles
  components/
    site-header.tsx               Sticky nav
    site-footer.tsx               Footer, reads contact details from the data layer
    logo.tsx                      Wordmark, shared by header and footer
    facility-card.tsx             One facility, with capacity and capital summary
    capital-project-row.tsx       One capital project, with phase badge and progress bar
    feature-card.tsx              One planning capability tile
    stat.tsx                      Label / value pair for `<dl>` metric blocks
    badge.tsx                     Status, phase and condition badges
    labels.ts                     Enum -> display label and badge variant maps
    contact-form.tsx              Client form — Server Action + inline field errors
    icons.tsx                     Inline SVG icon set (no icon dependency)
    error-state.tsx               Shared error card, digest reader and retry action
    route-error.tsx               Shared route error boundary wrapper + logging hook
    not-found-state.tsx           Shared 404 layout for public and admin pages
    loading/
      skeleton.tsx                Accessible skeleton primitives (role="status")
      route-skeletons.tsx         Public, planner and admin route skeletons
    planner/
      building-planner.tsx        Client boundary: state, localStorage and example loading
      building-reducer.ts         Pure reducer for rooms, floors and placed assets
      planner-shell.tsx           Shared page frame for all three planner verticals
      planner-motifs.tsx          Decorative inline-SVG motif per planner theme
      planner-section-route.tsx   Server entry for `/planner/<vertical>/<section>` URLs
      planner-switcher.tsx        Themed tabs linking the three planners
      planner-location-card.tsx   Sticky "You are here" floor and room navigator
      floor-card.tsx              Floor section and grouped add-room dropdown
      room-card.tsx               Room header, item lists and quantity controls
      room-infection-control.tsx  Collapsible IPC measures and citations in a room card
      room-design-requirements.tsx  Collapsible iHFG / GAHAR-EgyCode room reference and area status
      room-settings.tsx           Room area and staffing-department settings
      asset-picker.tsx            Searchable, category-grouped compatible-item picker
      planner-summary.tsx         Totals, category breakdown and utility requirements
      infection-control-summary-card.tsx  IPC coverage tab content
      design-requirements-summary-card.tsx  Design coverage tab content
      egy-code-summary-card.tsx  GAHAR-EgyCode coverage, general rules and finishes tab content
      staffing-overview-card.tsx  Read-only staffing overview tab (Review and summary drawer)
      staffing-overview-content.tsx  Shared read-only departments, rooms and staff view
      staffing/staffing-workspace.tsx  Staffing & HR step: derived departments, room linkage and staff counts
      bill-of-materials.tsx       Aggregated quantity and cost table
  lib/
    types.ts                      Domain types (Facility, Zone, CapitalProject, planner, ...)
    data.ts                       Cached read layer + review-request mutation
    db.ts                         Prisma client singleton
    database-url.ts               Runtime Neon pooled URL + pool parameters
    review-request.ts             Topic options and shared form state types
    fixtures/
      facilities.ts               Portfolio seed data (not read by pages)
    format.ts                     Currency, area and percent formatting
    planner.ts                    Barrel for the pure planner helpers
    planner/infection-control.ts  IPC baseline/override resolution and summary
    planner/design-requirements.ts  iHFG requirement resolution, area status and summary
    planner/egycode.ts            GAHAR-EgyCode room lookup, area check and summary
    planner/staffing.ts           HR department, role and FTE summary from the plan
    planner-verticals.ts          Page copy, storage keys and defaults per vertical
    routes/
      registry.ts                 Unique route/feature IDs, patterns, permissions and nav metadata
      access.ts                   Permission-ready route guards and wildcard matching
    staffing-data/
      constants.ts                Full-time week, allowed types and disciplines
      healthcare-departments.ts   Curated hospital HR departments
      healthcare-roles.ts         Hospital medical and non-medical roles
      healthcare-lines.ts         Illustrative hospital starter shift lines
      hospitality-departments.ts  Curated hotel HR departments
      hospitality-roles.ts        Standard hotel org-chart roles
      hospitality-lines.ts        Illustrative hotel starter shift lines
      room-map.ts                 Room template -> HR department mapping
      validation.ts               Catalog validation and the shared FTE helper
    planner-data/
      index.ts                    Combines the healthcare catalog and re-exports the hotel catalog
      rooms.ts                    Room templates and recommended-setup references
      setups.ts                   Reusable recommended-setup lists and the q() helper
      devices.ts                  Point-of-care devices
      equipment.ts                Major clinical, imaging, surgical and lab equipment
      medical-furniture.ts        Clinical furniture, carts and storage
      non-medical-furniture.ts    Office, waiting, meeting and staff furniture
      machines.ts                 Plant, IT, laundry and back-of-house machinery
      presets.ts                  Example hospital buildings
      bed-classes.ts              Bed classes, inclusion rules and template defaults
      hotel/
        index.ts                  Combines the hotel room, asset and preset data
        rooms.ts                  Guest room, suite and back-of-house templates
        setups.ts                 Reusable hotel recommended-setup lists
        devices.ts                Guest-facing and operational devices
        equipment.ts              Kitchen, laundry, AV and wellness equipment
        guest-furniture.ts        Guest room beds, casegoods and softgoods
        public-furniture.ts       Lobby, restaurant, meeting and outdoor furniture
        machines.ts               Plant, IT and laundry machinery
        presets.ts                Example select-service, city and resort hotels
prisma/
  data/
    catalog-assets-priced.csv     USD planning prices applied to the catalog
    catalog-assets-sources.csv    EGP ranges, FX, confidence and source notes
    catalog-infection-control.csv Authored IPC measures (category baseline + room overrides)
    catalog-infection-control-sources.csv  Cited sources for each IPC measure
    catalog-infection-control-coverage.csv Generated per-room coverage audit
    catalog-design-requirements.csv  iHFG design requirements (general + RDS rows)
    catalog-design-requirement-sources.csv  Cited iHFG sources
    catalog-design-requirement-coverage.csv Generated per-room coverage audit
    ihfg-room-map.csv            Hospital room template -> iHFG RDS mapping and area
    ihfg-import-report.json      Last iHFG RDS import report
    gahar-egycode-room-specs.csv GAHAR-EgyCode rows for 135 hospital rooms + 96 new room types
    gahar-egycode-general-rules.csv  GAHAR-EgyCode general rules
    gahar-egycode-finishes.csv   GAHAR-EgyCode finish criteria by space type
  schema.prisma                   Postgres schema (facilities, projects, catalog, requests)
  seed.ts                         Idempotent seed from fixtures + planner data + price overlay
  migrations/                     Applied SQL migrations
scripts/
  ihfg/import_rds.py              One-off public iHFG RDS importer (cached, resumable)
  gahar/import_egycode.py         Workbook -> GAHAR-EgyCode CSV importer
tests/
  factories/planner.ts            Deterministic plan, floor, room and site builders
  fixtures/catalog.ts             Lean staffing/asset/room catalog fixtures
  stubs/server-only.ts            Vitest alias for the server-only marker
vitest.config.mts                 Vitest 4 + jsdom 27 config, coverage scope and thresholds
vitest.setup.ts                   RTL cleanup and matchMedia/ResizeObserver stubs
```

## Domain model

- **`Facility`** — one site: type, status, location, site and floor area,
  licensed beds (`null` for outpatient sites), occupancy, service lines.
- **`Zone`** — a functional area inside a facility: function, area, utilization
  and a facility-condition-index style rating (`good` / `fair` / `poor`).
- **`CapitalProject`** — one project in the roadmap: category, phase, budget,
  start and target year, progress.
- **`RoomTemplate`** — a planner room type in one vertical: category, default
  area, patient beds, required utilities, a recommended asset setup and optional
  default service and HR department references.
- **`AssetTemplate`** — one of five planner item groups with a unit cost,
  utilities, compatible room categories and installation type. The groups are
  `device`, `equipment`, `medical-furniture`, `non-medical-furniture` and
  `machine` for hospitals, and `device`, `equipment`, `guest-furniture`,
  `public-furniture` and `machine` for hotels.
- **`BuildingPreset`** — an example floor plan with rooms and optional asset
  overrides, scoped to one vertical.
- **`StaffingDepartment`** — a curated HR org unit per vertical. It is separate
  from the service departments used by the service picker.
- **`StaffRole`** — one medical or non-medical position, its discipline and the
  departments it can be assigned to.
- **`StaffingLine`** — one shift pattern for a department and role: shift label,
  employment type, staff count, hours per shift and shifts per week. FTE is
  derived from these values, never typed.
- **`BuildingPlan`** — the client-side plan: named floors, placed rooms,
  quantities of placed assets and staffing overrides. It is serialisable so it
  can be persisted to an API later.
- **`InfectionControlMeasure`** — a cited IPC measure scoped to a room category
  or a specific room template. A room row replaces the category row with the
  same `measureKey`. Sources are stored separately with publisher, year, URL,
  region, confidence and verification date.

Money is stored in **cents**; areas in **square meters**. The sample portfolio is
four Texas sites (hospital, surgical center, outpatient clinic, diagnostic
center) with ten capital projects between them. The planner catalogs contain 133
hospital room templates with 249 assets, and 70 hotel spaces with 183 assets.
Assets, rooms and presets are scoped by a `vertical` column (`healthcare` or
`hospitality`) so both planners share the same tables. The staffing catalog adds
35 hospital and 14 hotel departments, 128 roles and illustrative starter shift
lines; every room template maps to one HR department.

## The data layer

Every page reads through the async functions in `src/lib/data.ts`:
`getFacilities`, `getFacilityBySlug`, `getCapitalProjects`,
`getPlanningCapabilities`, `getContactDetails` and `getPlannerCatalog`.

Facilities, capital projects and the planner catalog are stored in Postgres
(Neon) and read through Prisma. Planning capabilities and contact details are
still static copy. Pages and components never import fixtures or Prisma
directly; keep the return types in `src/lib/types.ts` unchanged when the
queries evolve.

The database-backed getters are wrapped in `"use cache"` with `cacheLife` and
`cacheTag`, so prerendered pages can include the data without a request-time
query. Tags are `facilities`, `facility-<slug>`, `projects` and
`planner-catalog-<vertical>`. The mappers return plain objects because cached
values must be serializable; `CapitalProject.budgetCents` is a Postgres
`BIGINT` converted to a number.

Asset structure still comes from `src/lib/planner-data/`. Unit prices are
overlaid from `prisma/data/catalog-assets-priced.csv`; the matching
`catalog-assets-sources.csv` carries the EGP ranges, FX rate, confidence and
source notes. The seed matches both files by asset ID and refuses to run if any
ID is missing, duplicated or unknown. The USD values in the database are
planning estimates, not verified procurement quotations. The current baseline
has 335 low-confidence expert estimates and 96 medium-confidence benchmark,
range or supplier-derived estimates.

Infection-control data is healthcare-only. It is authored in
`prisma/data/catalog-infection-control.csv` and
`catalog-infection-control-sources.csv`; the seed validates category and room
scopes, controlled values, source roles and each room's resolved coverage, then
regenerates `catalog-infection-control-coverage.csv`. `getPlannerCatalog()`
returns the measures with nested sources, and
`src/lib/planner/infection-control.ts` merges category baselines with room
overrides by `measure_key`. High-risk rooms are defined by
`INFECTION_CONTROL_HIGH_RISK_ROOM_IDS`, the high-risk categories and the
negative-pressure/HEPA utilities, with a small exclusion set for
procedure-support rooms; each needs 2–8 overrides and at least 8 resolved
measures. Every citation shows its region, confidence and checked
date. The Egyptian ICU row is national guidance and a local monitoring
indicator, not a global mandate.

iHFG design requirements are also healthcare-only. They are authored in
`prisma/data/catalog-design-requirements.csv` and
`catalog-design-requirement-sources.csv`, with the room-to-RDS mapping in
`ihfg-room-map.csv`. The seed validates scopes, sections, source roles,
kebab-case IDs and each room's resolved coverage, then regenerates
`catalog-design-requirement-coverage.csv`. `getPlannerCatalog()` returns the
requirements with nested sources. `src/lib/planner/design-requirements.ts`
resolves general rows, category overrides and room overrides by
`requirement_key`, compares the placed room area with the mapped iHFG minimum
and the template target, and aggregates coverage for the Design summary tab.
The public iHFG import is reproducible from `scripts/ihfg/import_rds.py`; the
script caches pages, throttles requests and writes `ihfg-import-report.json`.
Mapped rooms use the RDS `Net Room Area Briefed` value. Unmapped rooms keep the
template target and are labelled as unverified rather than given an iHFG claim.

GAHAR-EgyCode room specifications are also healthcare-only reference data,
shown beside the iHFG requirements. They are extracted from
`src/lib/planner-data/Egyptian_Code_Room_Specifications.xlsx` by
`scripts/gahar/import_egycode.py` into `gahar-egycode-room-specs.csv`,
`gahar-egycode-general-rules.csv` and `gahar-egycode-finishes.csv`, then seeded
into `EgyCodeRoomSpec`, `EgyCodeGeneralRule` and `EgyCodeFinish`. The room CSV
maps all 135 existing hospital templates (85 direct, 20 partial, 30 not found)
and lists 96 code-proposed room types (`NEW-001`..`NEW-096`) that are not yet
planner templates. `getPlannerCatalog("healthcare")` returns the three arrays;
hotel and university catalogs return empty arrays. `src/lib/planner/egycode.ts`
resolves the row for a placed room and compares its area with the Egyptian
minimum as a second reference beside the iHFG area of record. Per-bed bases
scale with the effective bed count, fixed-room bases respect any shared-room
minimum, and condition-based bases are shown as reference only.

Staffing data is separate from services and is stored in `StaffingDepartment`,
`StaffRole` and `StaffingLine`. `getPlannerCatalog()` returns the three arrays
for the requested vertical, and the admin dashboard writes them through the
`staffing-departments`, `staff-roles` and `staffing-lines` entities. The seed
validates every role's discipline and department applicability, every line's
department/role pair and every room's HR mapping. Authored departments and roles
are inserted only when missing, and starter lines only when that vertical has no
lines, so admin edits survive a re-seed. Departments and roles are scoped by
vertical; do not mix a hospital department into a hotel role.

### Local database setup

1. Copy `.env.example` to `.env` and paste the Neon **direct** (non-pooler)
   connection string into `DATABASE_URL` for migrations and seeds. Paste the
   **pooled** (pooler) string into `DATABASE_URL_POOLED`; the app's runtime
   Prisma client prefers it and falls back to `DATABASE_URL`. Runtime queries
   add `connect_timeout=15`, `pool_timeout=15`, `connection_limit=3` and
   `pgbouncer=true` on pooler hosts (`src/lib/database-url.ts`). `.env` is
   gitignored; never commit real credentials.
2. Apply the migrations and seed the reference data:

   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```

3. `npm run db:studio` opens Prisma Studio if you want to inspect rows.

The seed is idempotent. It replaces reference data (the asset, room and preset
catalog and each facility's zones and projects), so re-running it is safe while
no user-owned rows reference those records. Staffing is the exception: authored
departments and roles are only inserted when missing, and starter shift lines
are only inserted when a vertical has none, so admin edits are preserved.

### Schema notes

- Facility slugs are the primary key; zones and projects reference them.
- Enum-like fields are strings matching the unions in `src/lib/types.ts`.
  Validation stays in TypeScript for now.
- Project budgets are `BIGINT` because some portfolio values exceed the
  32-bit `integer` range.
- Asset unit costs stay `integer` USD cents. The price overlay also stores
  `priceConfidence`, source type/title/publisher/URL, the checked date and the
  cost basis so preliminary estimates are auditable in Prisma Studio.
- Catalog ordering is stored explicitly (`sortOrder`) so recommended setups,
  rooms and presets come back in the same order as the fixtures.
- `"use cache"` cannot serialize Prisma records, `BigInt` or `Date`; the
  mappers in `src/lib/data.ts` convert to domain shapes first.
- `getPlannerCatalog()` runs its queries in small batches instead of one large
  `Promise.all`, projects only the service columns the planner uses, and merges
  repeated design-requirement citation metadata from one deduplicated lookup
  so the hospital catalog stays within Neon's connection and transfer limits.

## Review requests

The contact form at `/contact` is a Server Action, not a client-only
placeholder. `submitReviewRequest` in `src/app/contact/actions.ts` validates
the fields on the server (required values, email format, topic whitelist and
length limits), then calls `createReviewRequest()` in `src/lib/data.ts`.

The client uses React's `useActionState` to show pending, field-error and
success states. Native `required`, `type="email"`, `minLength` and `maxLength`
attributes provide fast feedback; the server checks remain the source of truth.
A hidden honeypot field silently discards basic bot submissions.

Submissions are stored in the `ReviewRequest` table (status defaults to
`new`). They are user data: do **not** wrap the list in `"use cache"` or add a
public page for them. To view and triage them locally:

```bash
npm run db:studio
```

Open the `ReviewRequest` model. For production, add an authenticated admin page
or a notification email instead of exposing the table.

## Authentication and access

Authentication uses Auth.js / NextAuth v5 with the Prisma adapter, JWT sessions,
email-and-password credentials and optional Google OAuth (`AUTH_GOOGLE_ID` /
`AUTH_GOOGLE_SECRET`). Every request hydrates the current user, role, status,
vertical grants, role permission template and per-user overrides from Postgres
in `getViewer()`, so super-admin changes take effect immediately; a
`sessionVersion` mismatch invalidates stale tokens.

Account types and defaults (all editable per role at `/admin/roles`, with
per-user allow/deny overrides at `/admin/users`; deny wins):

- **Guest**: public pages only (home, facilities, contact, login/signup); no
  planner links and `/planner/*` redirects to `/login`.
- **Pending / suspended**: `/account` and `/pending` only; planner URLs
  redirect to `/pending` and no overrides apply until approved.
- **Planner**: only the verticals granted by a super admin, and only the
  permitted steps/actions inside each. Self-signup creates a `pending` planner
  with no vertical grants until approved.
- **Reviewer / client**: account access only for now; comment capabilities are
  reserved for plan sharing in the next phase.
- **Admin**: admin dashboard capabilities (except super-admin-only users and
  role templates) plus the PDF endpoint; no planner access unless a super admin
  grants a vertical and planner capabilities as overrides.
- **Super admin**: immutable wildcard access to everything, including
  `/admin/users` (user approval, role assignment, vertical grants, overrides,
  invitations, password-reset links and session invalidation) and `/admin/roles`
  (role templates).

Bootstrap the first super admin from the CLI (never a public setup page):

```bash
BOOTSTRAP_SUPER_ADMIN_EMAIL="you@example.com" \
BOOTSTRAP_SUPER_ADMIN_PASSWORD="a-long-password-123" \
npm run auth:bootstrap-super-admin
```

Super admins manage users, vertical grants, permission overrides and
invitations at `/admin/users`, where one-time invitation links (7 days) and
password-reset links (24 hours) are generated for manual copying until an email
provider is added. Role-wide default capabilities are edited at `/admin/roles`.

Password recovery and change:

- Active accounts of any role can submit `/forgot-password` (linked from
  `/login`). Unknown, pending and suspended emails receive the same generic
  confirmation, no email is enumerated, and repeat submissions are throttled.
- The request appears in the **Password reset requests** queue at
  `/admin/users`, visible only to super admins. The super admin can **Create
  reset link** (re-checking that the account is still active) or **Dismiss**
  it, then send the one-time 24-hour link manually. Using the link resolves any
  pending request and invalidates existing sessions.
- Active signed-in users can change their password from `/account` (or set a
  first password for a Google-only account after entering their current one
  when present). The form includes live policy requirements, confirm-password
  matching and show/hide eye controls; a successful change signs out every
  session, including the current one.

## Admin dashboard

`/admin` is a request-time dashboard for reference data and inbox review. It
requires an active admin or super-admin account; guests are sent to `/login`
and other signed-in accounts to `/account` or `/pending`. The **Users & access**
group is shown to super admins only. Invalid entity keys and missing saved plans
show the admin-scoped 404 (`src/app/admin/not-found.tsx`) inside the admin
shell. The **Staffing** group contains three entities:
**Staffing departments**, **HR roles** and **Department staffing**. Rooms also
gain a **Default staffing department** field. Edits invalidate the matching
`planner-catalog-<vertical>` tag.

The **Services** group manages the healthcare service catalogue: **Services**
(create, edit, deactivate, delete), **Service specialties**, **Service
departments** and **Service categories** (create, edit, delete when
unreferenced). New service codes are generated by the system as the specialty
code plus the next four-digit sequence (for example `CAR0048`), never typed by
the admin; existing codes are immutable. Every service also carries a read-only
charge code: imported source tariff codes are preserved, blank ones are
backfilled and new services are assigned `CHG-` plus the service code (for
example `CHG-CAR0048`). Both codes are shown in the services list. Deleting a
service requires the admin delete password (`ADMIN_DELETE_PASSWORD`, default
`Joesam`); prefer deactivating a service so saved plans keep resolving. A
service's department decides its service family and department type, and its
room categories and exact room template ids decide
which room pickers offer it. Admin edits set `adminEdited` on the row, and
`npm run db:import-services` skips those rows, including admin-created services,
until it is run with `--overwrite`. Service cache tags are `planner-catalog`
and `planner-catalog-healthcare`.

## Virtual building planners

`/planner/hospitals` assembles a hospital floor by floor; `/planner/hotels` does
the same for a hotel, and `/planner/universities` for a university campus. Each
sidebar step is a real section URL such as `/planner/hospitals/staffing`, so
clicking a step updates the address bar, back/forward moves between steps, and
a section can be reloaded or shared directly. The older `/planner` URL
redirects to `/planner/hospitals`. Each vertical has its own route, permission
namespace, catalog and saved-plan key. All three share one interaction model:
rooms are added from a grouped dropdown, then equipped from exactly five item
groups.

A sticky **You are here** card at the top of the Floors section follows the floor
and room in view. It shows the current location, offers floor and room pickers,
steps to the previous or next floor and returns to the top of the section. Room
and floor jump targets carry scroll margins so the card never hides the selected
card when navigating.

| Vertical | Item groups                                                                 |
| -------- | --------------------------------------------------------------------------- |
| Hospital | devices, equipment, medical furniture, non-medical furniture, machines       |
| Hotel    | devices, equipment, guest room furniture, public & staff furniture, machines |

The hospital catalog covers 15 room categories, from inpatient and critical care
through imaging, laboratories, pharmacy, sterile processing, rehabilitation,
support, administration and plant engineering. The hotel catalog covers 15
spaces: guest rooms, suites, front office and lobby, food and beverage, kitchen
and servery, meeting and events, wellness and leisure, housekeeping and laundry,
back of house, guest services, health and safety, parking and transport, outdoor
and leisure, engineering and plant, plus shared administrative and staff areas.

Each room template declares its default area, bed count, default bed class,
utilities and a recommended setup. Asset compatibility is data-driven: every
asset lists the room categories it belongs in, and `"all"` is reserved for
genuinely universal items such as waste bins.

The planner distinguishes the headline bed figure from every bed or space in the
plan. A room can override the template's bed count and class, and a count of `0`
is valid. Classes marked as included make up the headline figure; nursery
bassinets, surgical recovery, treatment/procedure spaces and staff beds stay
visible in the bed-classification summary but are not counted. Emergency,
observation/reception, PICU and the incubator types are included. The admin
**Bed classes** entity owns the class catalogue and inclusion rules.

Floor layout areas are checked against the Foot Print on ground and upper floors,
and against the land area on parking and basement floors. Basement floors accept
only support and logistics, administrative and staff, and plant and engineering
rooms (plus the equivalent back-of-house, housekeeping, administrative and plant
categories in the hotel planner). Non-room areas remain available on every
floor, including parking floors.

The government building allowance is entered as the permitted number of ground
and upper floors. The planner calculates the government total building area as
the Foot Print area multiplied by that floor count; parking and basement floors
do not reduce it.

Oxygen storage has its own placement rules. Medical gas cylinder storage is
allowed on ground and basement floors. The oxygen tank room opens a volume
prompt before it is added: tanks under 5,000 L are portable and allowed on ground
or basement floors, exactly 5,000 L is a fixed ground-floor tank, and tanks above
5,000 L are added to the external oxygen compound on the land. The room settings
keep the tank volume editable and warn if a changed volume no longer suits the
floor. The external compound's area counts towards total building area but is
not deducted from the government allowance, and its tank and alarm assets are
included in the bill of materials.

Non-room breakdown lines are entered in square metres. The planner calculates
each line's percentage of the floor layout area automatically, so changing the
layout area does not rewrite the entered areas. The suggested layout area is the
net room area plus the total defined non-room area.

The summary panel totals the headline bed figure, all bed spaces, area, item
quantities, estimated asset cost, category spend and the building services the
plan requires. Its bed-classification card groups included beds and shows the
excluded spaces separately. The bill of materials aggregates every placed item
across rooms and the external oxygen compound, with quantities, unit costs and
extended costs.

### Infection control

Each hospital room card includes a collapsible **Infection prevention and
control** section. It shows the room's resolved category baseline plus any
room-specific overrides, grouped by domain, with requirement, precaution,
lifecycle, design/operations/verification content and a citation list. The
summary panel adds an **IPC** tab with coverage counts, domains, confidence and
the rooms that are missing data or below the high-risk target. The data is a
planning reference; confirm it against current national guidance and the
facility's local infection-control policy.

### iHFG design requirements

Each hospital room card also includes a collapsible **Design requirements**
section. It resolves a general baseline, category overrides and the mapped iHFG
Room Data Sheet rows, grouped by the five RDS sections. Each row shows the
source level (Mandatory, Recommended or Optional), the planner priority
(Critical, Priority 1 or Priority 2), stage, applies-to, quantity, confidence
and citation. The summary adds a **Design** tab with coverage, priority mixes,
area exceptions and sources.

Room areas stay editable. A mapped room below its iHFG minimum shows a critical
hint and a **Use minimum** action. An unmapped room compares against the
template target and is labelled unverified. An area above the template target is
informational only, never a compliance failure. Some iHFG minima are larger than
the original template area; the seed raises the recommended area for new rooms
to the minimum, while saved rooms are never rewritten.

In **Rooms & beds**, the room list and room card badge show the GAHAR-EgyCode
match/area status, room settings show both the iHFG/template area check and the
GAHAR-EgyCode area check, **Use minimum** applies the higher applicable minimum
(reference-only bases excluded), and the program section carries the full
GAHAR-EgyCode room specification with Arabic/English name, minimum area and
basis, minimum side, sanitary, utility, furniture, equipment and other
requirements, review notes and clause/page citation.

In **Fit-out**, the **Design requirements** block has two standard tabs:
**iHFG** (the existing room data sheet and area status) and **GAHAR-EgyCode**.
The Egyptian tab shows the same code row in detail. Its area status is separate
from the iHFG status and does not change the planner's area of record. The
Design summary tab adds a **GAHAR-EgyCode room reference** card with coverage
counts, per-room Egyptian area status, the 96 code-proposed new room types, the
12 general rules and the 22 finish criteria.

The minimum area also follows the room’s effective bed count. A multi-bed ICU,
HDU or double room is compared with its per-bed rule instead of a single-bay
minimum, and the neonatal bays scale their per-baby area. `icu-multi-bay` is the
dedicated open-bay template (4 beds / 48 m² by default); `icu-bay` stays the
single-bed template and scales when its bed count is overridden. The area basis,
per-bed rate, source and confidence are editable in **Admin → Rooms → Bed area
rules**, and those four fields survive `npm run db:seed`.

Isolation rooms are single-patient: the negative-pressure isolation room, the
protective isolation room and the isolation ICU room are capped at one bed.
Entering a higher count in room settings keeps the plan at one bed and the room
explains the limit; the admin refuses to save a template default above the cap.

### HR staffing

Both planners have a dedicated **Staffing & HR** step between Rooms & beds and
Fit-out. Hospital roles are split into **medical** (physicians, nurses,
dentists, pharmacists, therapists and medical technicians) and **non-medical**
(administration, finance, HR, IT, facilities, housekeeping, laundry, security,
procurement, catering and support). The hotel planner uses a standard hotel
organisation chart: general administration, front office, housekeeping, laundry,
food & beverage, kitchen, engineering and maintenance, security, spa &
recreation, sales & marketing, finance, HR, IT and purchasing and stores.

Departments are derived from placed rooms. Every room template maps to one HR
department, and the room settings or the Staffing & HR step can override it for
that placed room. Departments that do not occupy a planned room (HR, finance, IT
and similar) are included manually in the Staffing & HR step. Each department
shows its included rooms and included staff (baseline shift lines grouped by
role), with headcount, weekly hours and FTE. The Review tab and the summary
drawer show the same information read-only, with an **Edit staffing** action
that opens the Staffing & HR step. The admin saved-plan page and the saved PDF
read the same `summarizeStaffing()` result, including per-department rooms and
the unassigned-room list.

FTE is always calculated, never typed:

```
weekly hours = staff × hours per shift × shifts per week
FTE          = weekly hours ÷ 48
```

For example, 4 staff × 8h × 6 shifts = 192h; 2 staff × 8h × 3 shifts = 48h;
1 staff × 12h × 2 shifts = 24h; 264h ÷ 48h = **5.5 FTE**. A full-time week is
48 hours. Headcount counts people; FTE counts contracted hours.

The admin dashboard owns the baseline shift lines. A saved plan can override the
**staff count per line** only; hours per shift, shifts per week, roles and
departments stay as the admin defined them. Reset a line, a department or the
whole plan to return to the baseline. This is contractual workforce planning,
not payroll or rostering: annual leave, sickness, training and relief staff are
not modelled.

The tracked data model, decisions and verification notes live in
`docs/hr-staffing-plan.md`.

### Persistence and examples

- State is held in the `BuildingPlanner` client component. Each vertical has its
  own storage key: `joehealthplan.virtual-building.v1` for hospitals and
  `joehealthplan.virtual-hotel.v1` for hotels.
- Reloading restores the saved plan. **Reset** clears it.
- **Load example** replaces the plan after confirmation using one of the presets
  in `src/lib/planner-data/presets.ts` or `src/lib/planner-data/hotel/presets.ts`.
- Room, asset and floor IDs are generated only in event handlers. This matters
  because `crypto.randomUUID()` and `Math.random()` throw during prerendering
  with `cacheComponents`.

### Adding catalog data

Hospital data lives in `src/lib/planner-data/`; hotel data lives in
`src/lib/planner-data/hotel/`. Hotel asset and room IDs are prefixed with
`hotel-` so they cannot collide with hospital IDs in the shared tables.

1. Add an `AssetTemplate` to the matching file with a unique kebab-case `id`, a
   fallback unit cost in cents, utilities, installation type and compatible room
   categories.
2. Add or reuse a recommended setup in `setups.ts` using `q("asset-id", qty)`.
   Composite hotel setups use `mergeSetups()` so an asset never appears twice in
   one room.
3. Add a `RoomTemplate` to `rooms.ts` with its category, default area, bed count,
   utilities and `recommendedSetup`.
4. Map every bed-bearing room to a default bed class in
   `src/lib/planner-data/bed-classes.ts`; the seed rejects a room with beds and
   no class.
5. Add a row for every new hospital room to `prisma/data/ihfg-room-map.csv`; use
   `unmapped` with the template area when no defensible iHFG RDS match exists.
6. Add a GAHAR-EgyCode row for every new hospital room to
   `prisma/data/gahar-egycode-room-specs.csv` (or the source workbook) so the
   seed's full-template coverage check passes.
7. Update `presets.ts` only if the example building should include the new room.
8. Add one row for the new `id` to both
   `prisma/data/catalog-assets-priced.csv` and
   `prisma/data/catalog-assets-sources.csv`.
9. Verify every recommended asset ID and preset room ID resolves, then run
   `npm run db:seed`, lint, type-check and build.

### Adding staffing data

1. Add the department to `src/lib/staffing-data/healthcare-departments.ts` or
   `hospitality-departments.ts`. Hotel ids start with `hotel-dept-`.
2. Add each role to the matching `*-roles.ts` file with its staff type,
   discipline, grade and applicable department ids. Hotel roles are always
   non-medical and use `hotel-role-` ids.
3. Add illustrative starter lines to the matching `*-lines.ts` file. A role can
   have several lines for different shifts or employment types.
4. Map every new room template in `src/lib/staffing-data/room-map.ts`. The seed
   fails if a room has no HR department or a role is not applicable to its
   department.
5. Run `npm run db:seed`. Authored rows are inserted only when missing, so
   existing rows are admin-owned; edit them in the dashboard. To re-insert an
   authored row, delete it in the dashboard first and seed again.

### Adding infection-control data

1. Add a category baseline row to
   `prisma/data/catalog-infection-control.csv` with a stable `measure_key`, a
   domain, requirement, lifecycle stage and design/operations/verification
   content. Category baselines apply to every room in the category.
2. Add a room override with the same `measure_key` when one room needs a
   different requirement; the room row replaces the baseline. Use a new key
   when the room needs an additional measure.
3. Add at least one primary row and normally one supporting row to
   `catalog-infection-control-sources.csv`, with publisher, year, URL, region,
   guidance type and the date checked. Never invent a URL or section.
4. Add the room to `INFECTION_CONTROL_HIGH_RISK_ROOM_IDS` if it needs
   room-specific controls, then verify it has 2–8 overrides and at least 8
   resolved measures.
5. Run `npm run db:seed`; the seed validates the data and regenerates the
   coverage CSV. Then run lint, type-check and build.

### Adding or regenerating iHFG design data

1. Update the room-to-RDS mapping in `prisma/data/ihfg-room-map.csv` or adjust
   `ROOM_MAP` in `scripts/ihfg/import_rds.py`, then run
   `python scripts/ihfg/import_rds.py`. The importer needs Python 3 and
   `lxml`; it caches public iHFG pages, throttles requests and rewrites the
   requirement, source and report files.
2. Review `prisma/data/ihfg-import-report.json`; every room must be mapped or
   explicitly `unmapped`, and every mapped page must expose a net room area.
3. Run `npm run db:seed`. The seed validates room IDs, scopes, kebab-case IDs,
   source roles and area coverage, and regenerates
   `catalog-design-requirement-coverage.csv`.
4. Run lint, type-check and build. The public iHFG pages change over time, so
   keep the verification date and source URL with every regenerated row.

### Adding or regenerating GAHAR-EgyCode data

1. Update `src/lib/planner-data/Egyptian_Code_Room_Specifications.xlsx` or
   adjust `scripts/gahar/import_egycode.py`, then run
   `python scripts/gahar/import_egycode.py`. The importer needs Python 3 and
   `openpyxl`; it rewrites the three `prisma/data/gahar-egycode-*.csv` files.
2. Review the generated CSVs, especially area-basis classifications and review
   notes. Rows with no room-level clause stay `not-found` rather than being
   filled from other standards.
3. Run `npm run db:seed`. The seed validates unique IDs, categories, the
   135-room template mapping, area-basis consistency and `NEW-###` ids.
4. Run lint, type-check and build.

Costs, utilities, room sizes, recommended setups, IPC measures, iHFG and
GAHAR-EgyCode design references are planning inputs for demonstration. They are
**not** procurement, engineering, clinical or design guidance.

## Testing

```bash
npm test              # run once; no database or .env values required
npm run test:watch    # watch mode
npm run test:coverage # v8 coverage with configured thresholds
```

The suite uses Vitest 4, jsdom 27, React Testing Library and
`@testing-library/user-event` (pinned for Node 20). Tests are co-located beside
the code as `*.test.ts` / `*.test.tsx`. Shared deterministic planners and
fixtures live in `tests/factories/planner.ts` and `tests/fixtures/catalog.ts`;
`server-only` is aliased to a stub in `tests/stubs/server-only.ts`.

Coverage focuses on planner calculations, reducer/migrations/storage, route
registry/access/coverage, report and PDF generation, planner components,
admin/contact actions and shared error/loading components. Catalog invariant
tests validate IDs and cross-references without hard-coding baseline counts.
Async Server Components are covered by `npm run build` and manual checks rather
than Vitest; Playwright/E2E is deferred to a follow-up branch. See
`AGENTS.md` for conventions and `docs/testing-and-resilience-plan.md` for the
implementation tracker.

## Things to know about this Next.js version

Next.js 16 with `cacheComponents: true` in `next.config.ts` changes a few rules
worth knowing before you add code:

- **No `dynamic`, `revalidate`, `fetchCache` or `dynamicParams` segment configs.**
  They fail the build. Caching is opt-in with the `"use cache"` directive, and
  lifetimes come from `cacheLife`.
- **Data is uncached by default**, so nothing is stale unless you ask for it.
- **Synchronous IO is rejected during prerendering.** `new Date()`,
  `Date.now()`, `Math.random()` and `crypto.randomUUID()` throw in a prerendered
  shell. That is why the footer's `COPYRIGHT_YEAR` is a constant.
- **`generateStaticParams` must return at least one param.** An empty array is a
  build error, which is why `facilities/[slug]` returns every facility slug.
- **Runtime data needs a `<Suspense>` boundary.** Reading `cookies()`,
  `headers()` or `searchParams` at the top of a page raises a validation error
  instead of silently making the route dynamic.
- The project ships the Next.js docs in `node_modules/next/dist/docs/`, and
  `AGENTS.md` points coding agents at them.

## Suggested next steps

1. Add Server Actions for facilities, zones and projects, and invalidate the
   matching `cacheTag`s after each mutation.
2. Add an authenticated admin view (or a notification email) for review
   requests, and keep the list uncached.
3. Add plan sharing links, plan-scoped reviewer access and plan-level comments
   (reviewer accounts exist but currently have no plan access).
4. Add outbound email delivery for invitations, password resets and review
   requests so copyable one-time links become automatic emails.
5. Track history per project (phase transitions, budget revisions) instead of
   the single `progressPct` snapshot.
6. Add plan versioning, plus export to CSV for the bill of materials (PDF export
   already exists for server-saved plans).
