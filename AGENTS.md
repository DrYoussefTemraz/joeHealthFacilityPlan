<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# JoeHealthPlan — engineering guide

## What this project is

JoeHealthPlan is a healthcare facility master-planning and capital-program site
with interactive **virtual hospital**, **virtual hotel** and **virtual
university** building planners at `/planner/hospitals`, `/planner/hotels` and
`/planner/universities`. Each planner exposes its steps at
`/planner/<vertical>/<section>` (`site`, `floors`, `rooms`, `staffing`,
`fitout`, `review`), and the sidebar updates that section URL without a server
navigation. `/planner` is a legacy redirect to `/planner/hospitals`. Verticals
share the same tables, pure planner logic and UI components; only the catalog
data, category sets, page copy and localStorage key differ. Each vertical owns
a sibling route prefix and its own permission namespace, so access to one
planner never implies access to another.

Stack: Next.js 16 App Router, React 19, TypeScript (strict), Tailwind CSS v4.
There is no UI component library and no 3D library; use the existing Tailwind
tokens and inline SVG icons.

## Commands

| Command             | Purpose                          |
| ------------------- | -------------------------------- |
| `npm run dev`       | Development server               |
| `npm run lint`      | ESLint                           |
| `npx tsc --noEmit`  | Type-check without emitting      |
| `npm test`          | Vitest unit/component suite (no DB needed) |
| `npm run test:watch`| Vitest in watch mode             |
| `npm run test:coverage` | Vitest with v8 coverage and thresholds |
| `npm run build`     | Production build / prerender check |
| `npm run db:migrate`| Create and apply a Prisma migration |
| `npm run db:seed`   | Re-seed reference data           |
| `npm run db:import-services` | Import the healthcare service workbook |
| `npm run db:studio` | Open Prisma Studio               |

Run lint, type-check and build before considering a change finished.

## Data layer

- Every page reads through the async accessors in `src/lib/data.ts`:
  `getFacilities`, `getFacilityBySlug`, `getCapitalProjects`,
  `getPlanningCapabilities`, `getContactDetails` and `getPlannerCatalog`.
- Facilities, capital projects and the planner catalog come from Postgres
  (Neon) through Prisma (`src/lib/db.ts`). Capabilities and contact details are
  still static copy.
- Runtime Prisma queries use `DATABASE_URL_POOLED` when set, falling back to
  `DATABASE_URL`; `src/lib/database-url.ts` adds `connect_timeout=15`,
  `pool_timeout=15`, `connection_limit=3` and `pgbouncer=true` on pooler hosts.
  Migrations and seeds still use the direct `DATABASE_URL` through the Prisma
  CLI. `getPlannerCatalog()` runs catalog queries in batches of at most four,
  selects only used service columns and fetches repeated design-requirement
  source metadata once before joining it back onto requirement links.
- `next.config.ts` raises `staticPageGenerationTimeout` and
  `experimental.useCacheTimeout` to 600 seconds so cold remote-Neon catalog
  fills do not trip the default 54-second `"use cache"` prerender timeout.
- Pages and components must not import fixtures or Prisma directly. Extend the
  accessors in `src/lib/data.ts` and keep the return types in
  `src/lib/types.ts` stable.
- The database-backed getters use `"use cache"` with `cacheLife` and
  `cacheTag`. Tags are `facilities`, `facility-<slug>`, `projects` and
  `planner-catalog-<vertical>`; invalidate them after mutations.
- Cached return values must be serializable. Mappers convert Prisma records
  to plain domain objects and Postgres `BIGINT` budgets to `number`.
- Money is stored in **cents**; areas are stored in **square meters**.
- Planner catalog seed data lives in `src/lib/planner-data/`:
  - Healthcare (default `plannerCatalog`): `rooms.ts`, `setups.ts`,
    `devices.ts`, `equipment.ts`, `medical-furniture.ts`,
    `non-medical-furniture.ts`, `machines.ts`, `presets.ts`,
    `bed-classes.ts`
  - Hospitality (`src/lib/planner-data/hotel/`, `hotelPlannerCatalog`):
    `rooms.ts`, `setups.ts`, `devices.ts`, `equipment.ts`,
    `guest-furniture.ts`, `public-furniture.ts`, `machines.ts`, `presets.ts`
  - `index.ts` combines the healthcare catalog and re-exports the hotel catalog.
    `bed-classes.ts` owns the bed-class catalogue and the template-to-class map
    for both verticals.
  - `2026-11` baseline: 133 hospital rooms / 249 assets / 3 presets and
    70 hotel rooms / 183 assets / 3 presets.
- `AssetTemplate`, `RoomTemplate` and `BuildingPreset` carry a `vertical`
  column (`"healthcare" | "hospitality"`). `getPlannerCatalog(vertical)` filters
  on it and defaults to `"healthcare"`; the hotel page must pass
  `"hospitality"`.
- Asset structure lives in `src/lib/planner-data/`, but unit prices are
  overlaid from `prisma/data/catalog-assets-priced.csv` and
  `prisma/data/catalog-assets-sources.csv`. The seed validates both files by
  asset ID and stores `priceConfidence`, source metadata and cost basis.
- Healthcare services come from
  `prisma/data/Youssef-Implementation-Template-healthcare-services.xlsx`
  through `npm run db:import-services` (`prisma/import-services.ts`);
  `db:seed` does not reload them. The importer applies
  `src/lib/planner-data/service-room-map.ts`, which maps workbook planning
  units and departments to room templates. Exact per-room additions live in
  `ROOM_TEMPLATE_SERVICE_CODES`; non-patient rooms are intentionally left
  without services. Run the importer after changing the map and check
  `prisma/data/service-import-report.json` for unmapped room services.
  The admin **Services** group edits `ServiceTemplate`, `ServiceSpecialty`,
  `ServiceDepartment` and `ServiceCategoryDef`; each admin write sets
  `adminEdited = true`. The importer skips admin-edited rows (and keeps
  admin-created services active) unless run with `--overwrite`, which restores
  workbook rows and clears their flag. Admin-created service codes are generated
  from the specialty code plus the next four-digit sequence (never typed) and
  cannot change. Charge codes are read-only too: `serviceChargeCode()` in
  `src/lib/service-codes.ts` makes `CHG-<serviceCode>` for new and blank rows,
  while imported source tariff codes are kept. Service deletion is gated by the
  admin delete password (`ADMIN_DELETE_PASSWORD`, default `Joesam`); deactivating
  is preferred so saved plans keep resolving.
- Infection-control reference data is healthcare-only and authored in
  `prisma/data/catalog-infection-control.csv` and
  `catalog-infection-control-sources.csv`. The seed validates category/room
  scopes, controlled values, source roles and every room's resolved coverage,
  then regenerates `catalog-infection-control-coverage.csv`.
  `getPlannerCatalog()` returns `infectionControlMeasures`; the resolver in
  `src/lib/planner/infection-control.ts` layers room overrides over category
  baselines by `measure_key`. High-risk rooms need 2–8 overrides and at least
  8 resolved measures. The source region is shown on every citation and local
  policy prevails; the Egyptian ICU row is `region=Egypt` and a local
  monitoring indicator, not a global mandate.
- iHFG design requirements are healthcare-only. The room-to-RDS mapping is
  `prisma/data/ihfg-room-map.csv`; requirement and citation rows are
  `catalog-design-requirements.csv` and `catalog-design-requirement-sources.csv`.
  `scripts/ihfg/import_rds.py` regenerates them from public iHFG Room Data
  Sheets and writes `ihfg-import-report.json`. The seed validates room IDs,
  scopes, sections, source roles, kebab-case IDs and area coverage, then
  regenerates `catalog-design-requirement-coverage.csv`. Mapped rooms use the
  RDS `Net Room Area Briefed` value as `minimumAreaSqm`; the seeded
  `defaultAreaSqm` is raised to the minimum when the original template was
  smaller, but saved room areas are never rewritten.
- GAHAR-EgyCode room specifications are healthcare-only reference data shown
  beside iHFG, not instead of it. The workbook
  `src/lib/planner-data/Egyptian_Code_Room_Specifications.xlsx` is converted by
  `scripts/gahar/import_egycode.py` into
  `prisma/data/gahar-egycode-room-specs.csv` (135 app-room rows + 96 new-room
  rows `NEW-001`..`NEW-096`), `gahar-egycode-general-rules.csv` and
  `gahar-egycode-finishes.csv`. The seed validates unique IDs, categories,
  match types, area-basis fields and full coverage of the 135 hospital room
  templates, then replaces `EgyCodeRoomSpec`, `EgyCodeGeneralRule` and
  `EgyCodeFinish`. `getPlannerCatalog()` returns `egyCodeRoomSpecs`,
  `egyCodeGeneralRules` and `egyCodeFinishes` for healthcare only (empty for
  hotel and university). `src/lib/planner/egycode.ts` owns the resolver,
  `getEgyCodeMinimumArea()`, `getRoomEgyCodeAreaAssessment()` and
  `summarizeEgyCode()`. Area bases are `room`, `bed`, `other` and `none`: `bed`
  scales with the effective bed count and respects single/shared/floor
  minimums, `room` uses the fixed minimum (plus shared-room minimum for 2+
  beds), `other` is reference only, and `none` or `not-found` has no automatic
  area verdict. The iHFG area assessment stays the planner's area of record;
  GAHAR adds a separate status in Rooms & beds (room badge, room list, room
  settings area panel and program specification card), the room's Design
  requirements tabs in Fit-out, the Design summary card, report and PDF.
  Room settings compare both standards and **Use minimum** applies the higher
  of the iHFG/template and GAHAR-EgyCode room minimums, excluding reference-only
  bases; the iHFG status remains the area of record. Adding a hospital room
  template requires a matching GAHAR app-room CSV row or the seed fails. The 96
  new code rooms are reference-only until setups, priced assets, staffing and
  floor rules exist.
- Bed-aware area rules are healthcare-only and stored on `RoomTemplate` as
  `minimumAreaBasis` (`"room"` or `"bed"`), `multiBedMinimumAreaPerBedSqm`,
  `bedAreaRuleSource` and `bedAreaRuleConfidence`. Authored defaults live in
  `src/lib/planner-data/bed-area-rules.ts`; the database columns are the runtime
  source of truth so the admin can edit them. A `"bed"` basis scales the mapped
  minimum with the effective bed count (used by the neonatal bays); a multi-bed
  rate applies when a placed room holds more than one bed and raises the
  minimum above the room base. `getRoomMinimumArea()` and
  `getRoomAreaAssessment()` in `src/lib/planner/design-requirements.ts` are the
  only resolvers. `npm run db:seed` snapshots and re-applies the four rule
  columns, so admin edits survive a re-seed.
- HR staffing is separate from services. Curated departments, roles and
  illustrative starter lines live in `src/lib/staffing-data/`
  (`healthcare-*.ts`, `hospitality-*.ts`, `constants.ts`, `room-map.ts`,
  `validation.ts`). Baseline: 35 hospital + 14 hotel departments and 128 roles.
  `getPlannerCatalog()` returns `staffingDepartments`, `staffRoles` and
  `staffingLines`; every room template maps to exactly one HR department.
  The seed validates discipline vs staff type, role/applicable-department pairs,
  line references and room mappings. Authored departments and roles are inserted
  only when missing, and starter lines only when a vertical has none, so admin
  edits survive `npm run db:seed`. Deleting a department also removes it from
  role applicability lists and clears room defaults.
- Facility fixtures live in `src/lib/fixtures/facilities.ts` and are seed input
  only. `prisma/seed.ts` is idempotent and replaces reference data.
- Contact form submissions use the Server Action in
  `src/app/contact/actions.ts`, which validates input and calls
  `createReviewRequest()` in `src/lib/data.ts`. Review requests are user data:
  never cache them or expose them on a public page; view them with
  `npm run db:studio`.
- Pure planner logic belongs in `src/lib/planner.ts` (compatibility, totals,
  bill of materials, category ordering). Keep UI components free of duplicated
  calculation logic.

## Planner conventions

- The five asset categories per vertical are exact:
  - Hospital: `device`, `equipment`, `medical-furniture`,
    `non-medical-furniture`, `machine`.
  - Hotel: `device`, `equipment`, `guest-furniture`, `public-furniture`,
    `machine`.
  Use `getAssetCategoryOrder(catalog.vertical)` and
  `getRoomCategoryOrder(catalog.vertical)` instead of the raw order constants so
  pickers and summaries stay vertical-aware.
- Room compatibility is data-driven through `AssetTemplate.roomCategories`.
  Use `"all"` only for genuinely universal items such as waste bins, sharps
  holders or Wi-Fi access points.
- Effective bed counts and classes live in `src/lib/planner/beds.ts`. The
  effective count is `room.bedCount ?? template.patientBeds`; the class is
  `room.bedClassId ?? template.defaultBedClassId`. A saved count of `0` is a
  valid override and must not fall back to the template. Use
  `getRoomBedCount()`, `getRoomBedClassId()`, `summarizeBeds()` and
  `formatBedClassCount()` instead of summing `patientBeds` in components.
- Isolation rooms are single-patient. `src/lib/planner/bed-limits.ts` caps
  `isolation-negative-pressure`, `protective-isolation-room` and
  `isolation-icu-room` at one bed, and `getRoomBedCount()` applies the cap so a
  saved or admin-entered count of 2 is still planned as one bed. The room
  settings input is capped and explains any saved count that was limited; the
  admin rejects a template default above the cap. Do not raise these limits
  without a clinical brief that allows multi-patient isolation.
- Bed classes are vertical-scoped reference data in `bed-classes.ts`, with a
  group, an `includeInBedCount` flag and a singular `unitLabel`. The headline
  total includes internal, ICU, CCU, PICU, trauma ICU, burn, step-down/HDU,
  maternity, pediatric, emergency, observation/reception and incubator classes.
  Nursery bassinets, surgical recovery, treatment/procedure spaces and staff beds
  are excluded by default but stay visible in the bed-classification summary.
  Incubator types are separate classes (conventional, open radiant warmer,
  hybrid, transport and isolation).
- `RoomTemplate.defaultBedClassId` is the template default; the admin owns it.
  Every room template with `patientBeds > 0` must have a map entry in
  `bed-classes.ts`; the seed fails a bed-bearing room without a class. The
  admin `Bed classes` entity is seed-owned, so `npm run db:seed` replaces
  catalogue edits.
- Room area is resolved from the effective bed count, not from the template
  default. Use `getRoomMinimumArea()` and `getRoomAreaAssessment()` with
  `getRoomBedCount(room, template)`. A multi-bed ICU bay, HDU bay or double room
  must never be compared with a single-bay minimum. `icu-multi-bay` is the
  dedicated open-bay template (4 beds / 48 m² default); `icu-bay` stays the
  single-bed template and scales when its bed count is overridden.
- Recommended setups live on room templates and reference asset IDs. Add new
  entries through `setups.ts` so recommendations stay reusable. Composite hotel
  setups use `mergeSetups()` so an asset appears once per room with a summed
  quantity; the database enforces one recommended line per room and asset.
- Catalog IDs are stable strings and should read as kebab-case identifiers. All
  hotel asset and room IDs start with `hotel-` to avoid collisions with hospital
  IDs in the shared tables.
- After adding data, verify that every recommended asset ID exists and every
  preset room template ID exists.
- IPC measures use a baseline/override model keyed by `measure_key`: a category
  row applies to every room in that category, and a room row replaces the
  category row with the same key. Add a room to
  `INFECTION_CONTROL_HIGH_RISK_ROOM_IDS` when it needs room-specific controls,
  then add 2–8 overrides; the seed fails if a high-risk room drops below the
  threshold or lacks design, operations or verification content. Procedure-
  support rooms in `INFECTION_CONTROL_NOT_HIGH_RISK_ROOM_IDS` keep any
  overrides but are not flagged as high-risk.
- iHFG design rows use the same override model keyed by `requirement_key`: room
  rows override category rows, which override the general baseline. Fixed
  fabric, fittings and services come from the RDS; loose furniture and mobile
  equipment stay in the room setup. Use
  `resolveRoomDesignRequirements()`, `getRoomAreaAssessment()` and
  `summarizeDesignRequirements()` from `src/lib/planner/design-requirements.ts`
  rather than reimplementing them in components. Below a mapped minimum is
  critical; above the template target is informational only; unmapped rooms use
  a clearly labelled template target.
- Staffing FTE is calculated in `src/lib/planner/staffing.ts` and exported as
  `summarizeStaffing()`. Weekly hours = staff × hours per shift × shifts per
  week; FTE = weekly hours ÷ 48. Never accept typed FTE or reimplement the
  formula in components. Plan state stores only manually included department
  ids and per-line staff-count overrides; the admin baseline owns hours, shifts,
  roles and departments.
- Staffing is its own **Staffing & HR** step in both verticals, between Rooms &
  beds and Fit-out. It auto-selects departments from placed rooms, lets the user
  include departments without rooms, reassign a room's department, edit staff
  counts and reset to baseline. The Review tab and summary drawer show a
  read-only staffing overview with an **Edit staffing** action that jumps to the
  step; they do not edit staffing inline. The effective department is
  `room.staffingDepartmentId ?? template.defaultStaffingDepartmentId`; rooms
  without one are reported as unassigned. `summarizeStaffing()` returns each
  department's included rooms, included roles and the unassigned-room list so
  the planner step, admin plan page and saved PDF all read the same summary.
- Site capacity is calculated in `src/lib/planner/site.ts`. The government
  allowance is entered as the permitted number of ground and upper floors
  (`site.allowedFloorCount`); the government total building area is derived as
  Foot Print area × that count. Do not add a direct allowance-area input. The
  future-extension allowance is a percentage of one floor's Foot Print
  (`footprintAreaSqm`), not of the government total building area. Parking and
  basement floors are excluded from the government building allowance and are
  checked against the full land area; ground and upper floors are checked
  against the Foot Print and deducted from the allowance. Use the summary fields
  rather than recalculating, and keep the user-facing term "Foot Print".
- Basement floor room categories are defined in
  `src/lib/planner/floor-rules.ts`. Hospital basements accept support &
  logistics, administrative & staff and plant & engineering rooms; hotel
  basements accept back-of-house, housekeeping & laundry, administrative &
  staff and engineering & plant rooms. Parking floors accept no rooms. Keep
  non-room areas available on every floor and enforce the same rule when a saved
  floor changes type.
- Oxygen storage placement is room-specific and enforced by
  `isRoomTemplateAllowedOnFloor()` in `src/lib/planner/floor-rules.ts`, using
  the rules in `src/lib/planner/oxygen-storage.ts`. Medical gas cylinder storage
  (`medical-gas-storage`) is allowed on ground and basement floors. The oxygen
  tank template (`oxygen-bulk-storage`) opens a volume prompt before it is
  added: under 5,000 L is portable (ground or basement), exactly 5,000 L is a
  fixed ground-floor tank, and above 5,000 L must be added to the external site
  compound. The prompt stores `oxygenTankVolumeL`; the room settings can change
  it and warn when the current floor or indoor template is no longer valid.
- The external oxygen compound is stored as `site.externalOxygenTank`
  (`volumeL`, `areaSqm`). Its area is included in total building area but is not
  deducted from the government allowance and is not part of interior
  unallocated area. Its equipment comes from `EXTERNAL_OXYGEN_TANK_SETUP` and is
  included in the building summary and bill of materials by
  `calculateBuildingSummary()` and `calculateBillOfMaterials()`.
- Non-room area lines store absolute `areaSqm`, not a percentage. Entering m²
  and deriving the share of the layout area is intentional: changing the layout
  area must not change an entered area. `calculateFloorNonRoomSummary()` derives
  the percentages and the suggested layout area (net room area + defined
  non-room area). Storage version 14 converts older percentage lines using the
  layout area, falling back to net room area; if both are zero, the legacy
  percentage is retained until a layout area is set. Version 14 also converts
  the old direct government allowance area to an allowed floor count using the
  Foot Print area, and normalises the oxygen tank volume and external oxygen
  compound fields. Version 15 preserves per-room bed-count and bed-class
  overrides; a missing value still means "use the template default".
- The planners are illustrative. Do not present costs, utilities, recommended
  setups, room sizes or design requirements as procurement, clinical or design
  guidance. Unit prices carry `priceConfidence`; the current baseline is mostly
  `low` (expert estimates), so keep the preliminary-estimate wording visible.
- Planner state is client-side and autosaved to
  `joehealthplan.virtual-building.v1` (hospital) or
  `joehealthplan.virtual-hotel.v1` (hotel) in localStorage. Page copy, storage
  keys and default names live in `src/lib/planner-verticals.ts`. State types are
  in `src/lib/types.ts` and are designed to be serialized to a future API.
- Generate room, asset and floor IDs only inside event handlers. The README
  explains why synchronous random IDs cannot run during prerendering.

## Adding catalog data

1. Add the asset to the matching file in `src/lib/planner-data/` (hospital) or
   `src/lib/planner-data/hotel/` (hotel) with a unique `id`, category,
   description, fallback unit cost in cents, utilities, compatible room
   categories and installation type. Prefix hotel IDs with `hotel-`.
2. Add or reuse a setup in the vertical's `setups.ts` using
   `q("asset-id", quantity)`; use `mergeSetups()` for composite hotel setups.
3. Add the room template to `rooms.ts` with the correct category, area, beds,
   utilities and `recommendedSetup`, then map it to one HR department in
   `src/lib/staffing-data/room-map.ts` and one default bed class in
   `src/lib/planner-data/bed-classes.ts` when `patientBeds > 0`. Add a
   `BED_AREA_RULES` entry when the room has more than one default bed or its
   minimum should scale with bed count; the seed fails a multi-bed room without
   a rule.
4. Add one row for every new hospital room to
   `prisma/data/ihfg-room-map.csv`; use `unmapped` with the template area when no
   defensible RDS match exists.
5. Add one GAHAR-EgyCode app-room row for every new hospital room to
   `prisma/data/gahar-egycode-room-specs.csv` (or its source workbook); the seed
   requires full coverage of the hospital room templates.
6. Add it to a preset in `presets.ts` only if the example building should show
   it.
7. Add one row for the new `id` to both
   `prisma/data/catalog-assets-priced.csv` and
   `prisma/data/catalog-assets-sources.csv`.
8. Run `npm run db:seed` to refresh the catalog tables, then lint, type-check and
   build.

## Route registry, permissions and navigation

- `src/lib/routes/registry.ts` is the single source of truth for route and
  feature identities, patterns, permissions, navigation metadata and parent
  links. Do not hard-code page hrefs or permission strings in components or
  Server Actions; use the registry helpers:
  - `getRouteHref("public.facilities")`, `getRouteById()`,
    `getRouteByPattern()`, `matchRoutePath()`, `getActiveNavRouteId()`
  - `getPlannerRouteId(vertical)` / `getPlannerRouteHref(vertical)` for
    `planner.healthcare`, `planner.hospitality` and `planner.universities`
  - `getPlannerStepRouteId()`, `getPlannerStepHref()`,
    `getPlannerStepFromPathname()`, `getPlannerSummaryRouteId()` and
    `getPlannerActionRouteId()` for vertical-scoped child features
  - `getAdminEntityRouteId(key, "list" | "new" | "edit" | "save" | "delete")`
- Permission keys follow `area.route.action` (for example
  `planner.healthcare.access`, `planner.hospitality.step.staffing`,
  `admin.entity.rooms.update`, `api.plans.pdf`). Planner verticals and their
  steps, summary tabs and actions are unique per vertical and non-public.
  Legacy `/planner` is `planner.legacy` and redirects to
  `planner.healthcare`; it is implemented in `next.config.ts` `redirects()`.
- `src/lib/routes/access.ts` provides `canAccessRoute()`,
  `canAccessPermission()`, `requireRouteAccess()`, `requirePermission()` and
  `filterAccessibleRoutes()`. Protected routes deny by default without a
  permission context; public routes stay open. A permission set supports `*`
  and dot-segment wildcards such as `planner.healthcare.*` or
  `admin.entity.rooms.*` without crossing vertical namespaces. Enforce the same
  registry IDs in layouts, pages, route handlers and Server Actions, not only
  in navigation.
- Authentication uses Auth.js / NextAuth v5 with the Prisma adapter, JWT
  sessions, email/password credentials and optional Google OAuth. Role, status,
  vertical grants, role permission templates and per-user permission overrides
  live in Postgres; `getViewer()` hydrates the current database user and
  resolves its effective permission keys on every request, and treats a
  `sessionVersion` mismatch as signed out. Never call `auth()`/`getViewer()`
  inside a `"use cache"` function.
- Permission model lives in `src/lib/auth/permissions.ts` (client-safe) and
  `src/lib/auth/permission-store.ts` (Prisma persistence):
  - `CAPABILITY_DEFINITIONS` is the vertical-agnostic capability catalogue.
    Planner capabilities expand to concrete keys per granted vertical
    (`planner.step.site` → `planner.healthcare.step.site`), covering access,
    per-step view/edit, summary tabs, actions, action plan and reserved
    comments. Admin, account and API capabilities are already concrete keys.
  - `RolePermission` stores editable role templates for `guest`, `planner`,
    `reviewer` and `admin`; `DEFAULT_ROLE_CAPABILITIES` seeds them (seed uses
    `skipDuplicates`, so admin edits survive `npm run db:seed`). Super admins
    edit templates and reset them to code defaults at `/admin/roles`
    (`admin.roles.read` / `admin.roles.update`).
  - `UserPermission` stores per-user `allow` / `deny` overrides. Deny wins;
    planner overrides only apply inside the user's granted verticals;
    `account.read` and super-admin-only capabilities cannot be overridden.
    Pending and suspended accounts cannot hold overrides.
  - `admin.users.*` and `admin.roles.*` are `superAdminOnly` and excluded from
    templates, overrides and assignable permissions. Active `super_admin`
    always resolves to `*`.
  - `resolveViewerPermissions()` hard-gates pending/suspended accounts to
    `account.read` only, expands role templates across granted verticals, then
    applies allow/deny overrides. `viewerPermissions()` / `viewerCan()` in
    `src/lib/auth/roles.ts` read the hydrated `viewer.permissions` and fall back
    to code defaults for legacy fixtures.
- Roles and access:
  - **Guest** (anonymous): public pages only (home, facilities, contact,
    login/signup). No planner links or planner URLs; `/planner/*` redirects to
    `/login`.
  - **Pending / suspended**: `/account` and `/pending` only; planner URLs and
    admin pages redirect to `/pending`.
  - **Planner**: sees and edits only granted verticals (`PlannerVerticalAccess`)
    and only permitted steps/actions. Self-signup creates a pending planner with
    no vertical grants until approved.
  - **Reviewer**: no planner or admin access until plan sharing lands (comment
    capability keys are reserved).
  - **Admin**: full admin dashboard by default except `admin.users.*` and
    `admin.roles.*`; no planner access unless a super admin grants a vertical
    plus planner capabilities as overrides.
  - **Super admin**: wildcard `*`, including `/admin/users` and `/admin/roles`.
  Super admins manage users, invitations, vertical grants, per-user permission
  overrides, password-reset links and session invalidation at `/admin/users`;
  bootstrap the first super admin from the CLI with
  `npm run auth:bootstrap-super-admin` (never a public setup page).
- Password recovery uses a no-email queue: `/forgot-password` records a
  `PasswordResetRequest` only for active accounts (all roles) and returns the
  same generic response for unknown/pending/suspended emails; repeated
  submissions are throttled. Super admins review pending requests at
  `/admin/users`, can create a one-time 24-hour reset link (re-checking that
  the account is still active) or dismiss it, and copy the link manually.
  Active signed-in users can also change or set (Google-only) a password on
  `/account`; the change verifies the current password when present, bumps
  `sessionVersion`, resolves pending reset tokens/requests and signs the user
  out. Shared password-policy checks and the live requirement checklist, match
  indicator and show/hide eye controls live in
  `src/lib/auth/password-policy.ts`, `src/components/auth/password-field.tsx`
  and `src/components/auth/new-password-fields.tsx`.
- `getPlannerVerticals()` discovers grantable planner verticals from the top
  level planner routes in the registry; user-management checkboxes, invitation
  validation, viewer filtering and permission grants must use it instead of
  hard-coding the vertical list.
- Admin layouts, pages and actions check effective permissions:
  `requireAdminShellPage()` admits any active account with at least one admin
  permission, `requireAdminRoutePage(routeId)` checks the specific route
  (for example `admin.entity.rooms.update`, `admin.plans.read`,
  `admin.plan.edit`), and record/plan actions use `requireAdminRouteAction()` /
  `canAccessAdminPermission()`. `requireSuperAdminPage()` and
  `getSuperAdminRouteViewer(routeId)` guard `/admin/users` and `/admin/roles`.
  `AdminShell` filters navigation by the viewer's effective permissions.
  `src/proxy.ts` only rejects impossible `/admin` path shapes.
- Planner pages and actions check permissions on the server and the client:
  `PlannerShell` redirects guests to `/login`, pending/suspended accounts to
  `/pending`, and ungranted verticals or a missing `planner.access` to
  `/account?denied=planner`. Step sections require
  `planner.<vertical>.step.<step>`; an unknown step redirects to the first
  allowed step. Save/complete actions and the PDF route require their specific
  permissions. Client components receive a `PlannerCapabilities` map:
  `PlannerStepNav` hides unpermitted steps, `PlannerStepIntro` and
  `ActionPlanSection` show a single eye **View only** badge when the content is
  viewable but not editable, controls are disabled, edit/export/reset/load
  actions are gated, and summary tabs and Review tabs are filtered. Read-only
  plans never autosave; edit-without-save shows the `nosave` local-only notice.
  Guest public navigation, footer links, home planner links and the planner
  switcher come from `allowedPlannerVerticals()`.
- Header/footer/nav links, planner switcher, step navigation, summary tabs and
  admin navigation derive their hrefs, labels and route IDs from the registry.
  Keep route metadata serialisable (icons are string names). When adding a
  page, Server Action, planner step/action or admin entity, register it and
  extend the route-coverage test; a route file without a registry entry fails
  `src/lib/routes/route-coverage.test.ts`.
- Every route file must be represented or intentionally exempt. Admin entity
  routes are expanded per `ADMIN_ENTITY_KEYS` rather than a single dynamic
  pattern. Planner step routes are concrete `/planner/<vertical>/<step>`
  patterns backed by `[section]/page.tsx` files with `generateStaticParams` for
  the six steps; unknown sections call `notFound()`. Do not nest one planner
  vertical under another vertical's path.
- Planner step navigation pushes `/planner/<vertical>/<step>` through
  `window.history.pushState`, listens for `popstate` for browser back/forward,
  and accepts a step directly on page load via the `[section]` route. Legacy
  hash links (`#summary`, `#staffing`, `#site-limits`, `#room-...`) map onto the
  matching section URL with `replaceState`. The admin plan editor reuses the
  planner but keeps its `/admin/plans/[id]/edit` URL unchanged.

## Loading and error boundaries

- Shared loading primitives live in `src/components/loading/skeleton.tsx`
  (`Skeleton`, `SkeletonGroup`) and
  `src/components/loading/route-skeletons.tsx`
  (`PageSkeleton`, `ListingSkeleton`, `FacilityDetailSkeleton`,
  `ContactSkeleton`, `PlannerSkeleton`, `PlannerWorkspaceSkeleton`,
  `AdminShellSkeleton`, `AdminOverviewSkeleton`, `AdminListSkeleton`,
  `AdminFormSkeleton`, `AdminPlanDetailSkeleton`). Every loading region wraps
  its decorative blocks in `SkeletonGroup` with `role="status"` and an
  `sr-only` label. Keep route `loading.tsx` files as thin wrappers and keep
  inline `<Suspense>` fallbacks where request-time reads (`connection()`,
  `params`, `searchParams`, `cookies()`, `headers()`) need a local boundary.
  `src/components/skeleton.tsx` re-exports the old names for compatibility;
  new code imports from `@/components/loading/...`.
- Shared error UI is `src/components/error-state.tsx` (`ErrorState`,
  `readErrorDigest`), `src/components/route-error.tsx` (`RouteError`,
  `useRouteErrorLog`) and `src/components/not-found-state.tsx`
  (`NotFoundState`). Route `error.tsx` files are tiny `"use client"` wrappers
  supplying copy and recovery links; `src/app/global-error.tsx` keeps its own
  `<html>`/`<body>`, global stylesheet import and theme script. Show only the
  error digest, never raw server messages. Preserve Next 16's `retry` prop
  (`{ error, retry }`), not the older `reset` convention.
- Route files exist for root, `facilities`, `facilities/[slug]`, `contact`,
  `planner` and `admin` loading/error boundaries, plus `app/admin/not-found.tsx`
  for invalid admin entities and missing saved plans. That admin 404 renders
  inside `AdminShell`; `src/app/admin/layout.tsx` requires an active
  admin/super-admin, sending guests to `/login` and other signed-in accounts to
  `/pending` or `/account`. `src/proxy.ts` only rejects impossible `/admin`
  path shapes (unknown/oversized paths may get the plain 404). With
  `cacheComponents`, streamed `notFound()` responses can carry HTTP 200 plus
  `noindex`; verify behaviour in a production build.

## Testing

- Stack: **Vitest 4** + **jsdom 27** + **React Testing Library**,
  `@testing-library/user-event`, `@testing-library/jest-dom` and
  `@vitest/coverage-v8`, pinned for Node 20. Playwright/E2E is deferred to a
  follow-up branch. Do not add Jest.
- Config: `vitest.config.mts`, setup `vitest.setup.ts`, shared builders
  `tests/factories/planner.ts` and fixtures `tests/fixtures/catalog.ts`.
  `server-only` is aliased to `tests/stubs/server-only.ts`; tests must pass
  without a live database or `.env` values (mock Prisma/data/headers when
  needed).
- Co-locate tests beside source as `*.test.ts` / `*.test.tsx`. Cover pure
  domain rules in `src/lib/planner*/`, reducer/migrations/storage, route
  registry/access/coverage, report/PDF, planner components and admin/contact
  actions. Prefer accessible queries (`getByRole`, `getByLabelText`) and
  visible outcomes/callbacks over class names or snapshots. Use explicit IDs
  in fixtures and no wall-clock/random values. Async Server Components are
  verified by `npm run build` + manual checks, not Vitest; do not add one
  trivial test per wrapper/static file.
- Coverage is scoped in `vitest.config.mts` to core logic, route/access,
  report, error/loading primitives and planner state, with global thresholds
  (statements/lines/functions 90, branches 80). Catalog invariant tests check
  IDs, asset/setup/room/department/bed-class references and price/source CSV
  coverage without hard-coding baseline counts.
- `"use client"` boundary note: tests import client components directly; use
  `fireEvent` for numeric inputs/selects when `userEvent` timing is flaky and
  scope duplicate labels with `getAllBy*`. Add `coverage/**` to ESLint ignores
  (already configured); don't lint generated coverage output.

## Next.js 16 constraints in this repo

`next.config.ts` enables `cacheComponents` and `partialPrefetching`.

- Do **not** add `dynamic`, `revalidate`, `fetchCache` or `dynamicParams`
  segment configs; they fail the build.
- Synchronous IO is rejected during prerendering: `new Date()`, `Date.now()`,
  `Math.random()` and `crypto.randomUUID()` must not run in render or module
  scope. Use static constants or generate values in event handlers.
- Runtime data reads (`cookies()`, `headers()`, `searchParams`) need a
  `<Suspense>` boundary. `connection()` keeps admin/request-time pages dynamic.
- `error.tsx`/`global-error.tsx` must be Client Components; `global-error.tsx`
  needs its own document, stylesheet import and theme script. Keep
  `notFound()` inside `admin/layout.tsx` for the disabled admin guard so it
  resolves to the public root 404.
- `generateStaticParams` must return at least one param.
- `"use client"` is declared at the interactive boundary
  (`building-planner.tsx`); components imported by it inherit the client graph.
- Cached getters (`"use cache"`) must return serializable values. Do not return
  Prisma records, `BigInt`, `Date`, class instances or functions; map to plain
  objects first.
- `npm run build` needs a reachable, seeded database because the data getters
  are prerendered.
- Read the relevant guide in `node_modules/next/dist/docs/` before changing
  routing, caching or data-fetching behaviour.

## Styling and UI conventions

- Use the semantic Tailwind tokens from `src/app/globals.css`: `bg-background`,
  `bg-card`, `bg-muted`, `border-border`, `text-foreground`,
  `text-muted-foreground`, `text-brand`, `bg-brand-soft`, `text-crit`, etc.
- Planner vertical themes are scoped by `data-planner-vertical` on the planner
  shell and workspace root, with light/dark token overrides in
  `src/app/globals.css`. Do not hard-code per-vertical colours in planner
  components; use the scoped tokens and the `planner-switcher-link` /
  `planner-masthead` classes. The switcher short labels and PDF accent live in
  `plannerVerticals[vertical].theme`. The active planner link in `site-nav.tsx`
  also receives `data-planner-vertical` so its selected pill matches the
  planner, while the rest of the site chrome stays neutral. A new vertical
  needs its palette tokens, PDF accent, motif in `planner-motifs.tsx` and theme
  test coverage.
- Match the existing visual language: `rounded-2xl` cards, `border-border`,
  compact badges, `text-sm`/`text-xs` helper copy and a single brand accent.
- Prefer native controls (`select`, `input`, `details`, `button`) for
  accessibility; add visible `focus-visible:ring-2 focus-visible:ring-brand`
  styles to new interactive elements.
- Do not add a UI or state-management dependency for the planner without
  discussing it first.

## Verification checklist for planner changes

- `/planner/hospitals`, `/planner/hotels` and `/planner/universities` render,
  `/planner` redirects to `/planner/hospitals`, and header/footer links work.
- Clicking a planner sidebar step changes the URL to
  `/planner/<vertical>/<step>` (for example `/planner/hospitals/staffing`),
  direct loads and reloads open that step, browser back/forward restores the
  previous step, and admin plan editing leaves its admin URL untouched.
- Adding a room places it on the chosen floor and resets the dropdown.
- The sticky **You are here** card follows the floor and room in view, its floor
  and room pickers jump to the target, previous/next floor stop at the ends, and
  scrolling or focusing a room updates the breadcrumb without hiding the target
  under the card.
- Basement floors offer only their allowed room categories; a floor-type change
  is blocked while it contains incompatible rooms, and older saved basements
  with incompatible rooms show a warning.
- Oxygen storage is asked for its tank volume before it is added. Cylinder
  storage and portable tanks (under 5,000 L) appear on ground and basement
  floors; a fixed 5,000 L tank appears only on the ground floor; above 5,000 L
  adds an external compound instead of a room. The external compound area counts
  in total building area but not the government allowance, and its assets appear
  in the bill of materials.
- Site & building limits accepts the permitted number of ground + upper floors
  and calculates the government total building area as Foot Print area × floors;
  parking and basement remain excluded and the extension remains a share of one
  floor's Foot Print.
- Non-room lines accept m² and show the automatically calculated percentage;
  changing the layout area keeps the entered areas fixed, and the suggested
  layout equals net room area plus defined non-room area.
- Only compatible assets appear in a room’s picker, grouped in the vertical’s
  five categories.
- Quantities, room totals, building summary and bill of materials agree.
- A room’s bed count and bed class can be overridden in room settings; `0` is a
  valid count; reset restores the template default; reload preserves overrides.
  The room badge, floor line, building summary and bed-classification card agree.
- Isolation rooms never hold more than one bed: entering a higher count keeps
  the plan at one bed, the room explains the cap, and the admin rejects a
  template default above the limit.
- A room’s minimum area follows its effective bed count. `icu-bay` at 4 beds
  requires 48 m² (12 m²/bed), `high-dependency-unit` at 3 beds requires 27 m²,
  the nursery at 4 bassinets requires 20 m², and `icu-multi-bay` defaults to
  4 beds / 48 m². **Use minimum** sets the effective value, and a below-minimum
  room counts in the **Rooms & beds** step until it is resolved.
- Admin **Rooms** exposes the area basis, multi-bed rate, rule source and
  confidence. Saving a rule updates the planner immediately, and the values
  survive `npm run db:seed`.
- The headline bed figure includes emergency, observation/reception, PICU and
  incubator classes. Nursery bassinets, surgical recovery, treatment, procedure
  and staff spaces are shown separately and do not change the headline figure.
  An unclassified room with beds shows a warning.
- Admin **Bed classes** creates, edits and deletes vertical-scoped classes and
  room templates expose a default bed class. The selected class must belong to
  the room’s planner.
- Every hospital room shows the general design baseline; mapped rooms show RDS
  requirements and the iHFG minimum, while unmapped rooms show the template
  target and an unverified label. Areas below the minimum warn; areas above the
  target are informational only. The hotel planner shows no design block and no
  Design summary tab.
- The Rooms & beds step shows GAHAR-EgyCode beside iHFG: room badges and the
  room list show the code match/area status, room settings show both area
  checks and **Use minimum** applies the higher applicable minimum, and the
  program section carries the full GAHAR-EgyCode room specification. Fit-out's
  **Design requirements** block has **iHFG** and **GAHAR-EgyCode** tabs with
  match type, Arabic/English name, area comparison and basis, minimum side,
  sanitary/utility/equipment/other requirements, review notes and clause/page
  citation. The Design summary tab includes the **GAHAR-EgyCode room
  reference** card with coverage, per-room Egyptian status, the 96 code-proposed
  new rooms, 12 general rules and 22 finish criteria; the saved-plan page and
  PDF include the GAHAR summary. GAHAR status never replaces the iHFG
  area-of-record status.
- Staffing & HR is step 4 of 6, between Rooms & beds and Fit-out. It lists
  departments auto-derived from placed rooms and departments included manually,
  reports unassigned rooms with a department picker, shows each department's
  included rooms and included staff, and lets the user change staff counts or
  reset a line, department or all overrides. Completing it requires at least one
  department and no unassigned rooms.
- Review's Staffing tab and the summary drawer are read-only: they show
  headcount, FTE, departments, included rooms and included staff (with
  medical/non-medical totals in hospital), plus an **Edit staffing** action that
  opens the Staffing & HR step. The room settings selector changes the
  department; the Fit-out room card no longer duplicates it. Unassigned rooms
  are reported; changing a staff count updates hours and FTE immediately, and
  reset restores the admin baseline.
- The admin saved-plan page shows the same read-only staffing overview
  (included rooms and roles per department) and the PDF's Staffing and HR
  section lists included rooms, staff totals and per-line overrides so all
  outputs match the saved plan's staffing step.
- Admin **Staffing departments**, **HR roles** and **Department staffing**
  create, edit and delete records; rooms expose the default staffing department;
  deleting a department leaves no dangling role ids or room defaults.
- Reloading restores the saved building; Reset clears it. Each vertical keeps a
  separate saved plan.
- Load example replaces the building after confirmation.
- Empty states, mobile stacking and dark mode look correct.
- Route registry tests pass and every new route/action/admin entity has a
  unique ID, pattern and permission key. Planner steps/tabs/actions carry the
  vertical-scoped route IDs; do not reuse `planner.healthcare` IDs for hotel or
  university features.
- Loading/error boundaries render with accessible `role="status"`/`role="alert"`,
  digest references and working retry/links. Unknown public URLs show the public
  404; admin unknown/missing routes for an active admin show the admin 404
  inside `AdminShell`; guests are sent to `/login` and other signed-in accounts
  are redirected away from the admin area.
- Auth flows work end to end: signup creates a pending planner, login sets a
  session, `/pending` shows approval state, `/forgot-password` queues requests
  for active accounts only with a generic response, active users can change or
  set a password on `/account` with live policy/match/eye feedback, super-admin
  invitations and password-reset links/request handling are one-time and
  copyable, `/admin/users` edits roles, status, vertical grants, permission
  overrides and session invalidation, `/admin/roles` edits role templates, and
  stale JWTs are rejected after role/status/password changes. Guests and
  pending/suspended accounts are redirected away from planners; approved
  planners can view/edit only granted verticals and permitted steps, and can
  save/export only when the matching capability is present; admins manage
  plans through `/admin` and get planner access only when explicitly granted a
  vertical plus planner capabilities.
- `npm test`, `npm run test:coverage`, `npm run lint`, `npx tsc --noEmit` and
  `npm run build` pass. After deleting `.next`, run `npx next typegen` (or the
  build) before `npx tsc --noEmit` so generated route types exist.
- No hydration warnings and no synchronous random IDs during prerender.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
