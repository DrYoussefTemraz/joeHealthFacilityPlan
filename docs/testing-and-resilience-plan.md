# Unit Testing + Error/Loading Resilience Implementation Plan

- Repository: `D:\programming\JoeHealthPlan`
- Branch: `UnitTestingImplementation`
- Date: 2026-12-24
- Status: Implemented — unit/component tests, loading/error resilience and route/permission registry are in place; Playwright/E2E is deferred to a follow-up branch.
- Locked decisions:
  - Stay on **Node 20** for this branch; use Vitest 4 + jsdom 27.
  - **Playwright/E2E is out of scope** for this branch.
  - Add an **admin-specific `not-found.tsx`** inside the admin shell, with a guard check so the disabled-admin 404 stays public and leak-free.

## Objectives

1. Add a strong, maintainable unit/component testing foundation using **Vitest + React Testing Library**.
2. Test business logic and interactive behaviour, not every file indiscriminately.
3. Audit and complete route-level `loading.tsx`, `error.tsx`, `not-found.tsx` and Suspense fallbacks across the application.
4. Unify shared loading and error primitives while allowing route-specific copy and recovery actions.
5. Add tests for the new shared error/loading components and critical route behaviour.
6. Keep all changes compatible with Next.js 16 App Router, React 19, `cacheComponents`, `partialPrefetching` and the existing Tailwind tokens.
7. Establish a **unique, route-specific route registry and permission-ready contract** before implementing route/navigation tests, so future roles and permissions can target every public page, planner route/step, admin entity, API route, server action and sidebar/menu item without refactoring route identities later.

## Non-goals

- No E2E conversion of every page into Playwright on day one; Playwright is a later safety net for critical flows.
- No one-test-file-per-source-file rule.
- No full visual redesign of loading/error screens.
- No testing of third-party libraries, generated Prisma files, static copy or Tailwind configuration.
- No changes to planner business rules unless required by tests or error/loading work.
- No full authentication/role-management UI in this branch yet; only the route identity and permission-ready contracts needed so roles/permissions can be added cleanly later.

---

# Part A — Unit and Component Testing

## A1. Recommended stack

| Concern | Choice |
| --- | --- |
| Test runner | **Vitest 4** (current Node is v20.19.5; Vitest 5 / jsdom 31 require newer Node) |
| DOM environment | **jsdom 27** |
| Component rendering/queries | **React Testing Library** + `@testing-library/dom` |
| User interactions | **@testing-library/user-event** |
| Matchers | **@testing-library/jest-dom** |
| React transforms | **@vitejs/plugin-react** |
| Path aliases | **vite-tsconfig-paths** |
| Coverage | **@vitest/coverage-v8** |
| E2E | Deferred to a follow-up branch |

Node decision: stay on Node 20.19.5 and pin `vitest@^4.1.12` + `jsdom@^27.4.0`. Do not install latest Vitest 5 / jsdom 31 until the project upgrades Node. Do not install both Vitest and Jest.

Next.js 16 constraint: Vitest and Jest do not support `async` Server Components. Unit-test the pure logic and synchronous client components they compose; verify async pages through component data tests and the real app during manual verification in this branch.

## A2. Test placement and conventions

- Co-locate unit/component tests beside source files:
  - `src/lib/planner/staffing.test.ts`
  - `src/components/planner/staffing/staffing-workspace.test.tsx`
- Shared deterministic builders/fixtures:
  - `tests/factories/planner.ts` — rooms, floors, building plans, minimal catalogs
  - `tests/fixtures/catalog.ts` — lean staffing/asset/room catalog fixtures
  - `tests/stubs/server-only.ts` — empty stub for Vitest alias
- Prefer accessible queries (`getByRole`, `getByLabelText`) over class names or DOM structure.
- Use `userEvent` for clicks/typing/selecting.
- Do not write broad snapshots. Test visible outcomes, callbacks and state transitions.
- Use explicit IDs in fixtures rather than random IDs.
- Mock `next/headers`, `next/navigation`, `next/link` only where required; keep client components callback-driven where possible.

## A3. Setup files and scripts

Planned root files:

- `vitest.config.mts`
- `vitest.setup.ts`
- `tests/stubs/server-only.ts`

Initial configuration sketch:

```ts
// vitest.config.mts
import path from "node:path";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    alias: {
      "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}", "tests/**/*.{test,spec}.{ts,tsx}"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
    },
  },
});
```

`vitest.setup.ts` should import `@testing-library/jest-dom/vitest`, register `cleanup()` in `afterEach`, and add lightweight stubs for `matchMedia` / `ResizeObserver` only if component tests need them.

Planned `package.json` scripts:

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

## A4. Priority test inventory

### Core logic — must have

- `src/lib/planner/staffing.ts`
  - FTE formula and 48-hour week
  - medical/non-medical totals
  - per-line overrides, reset and no override
  - included rooms per department
  - manual department inclusion
  - unassigned rooms and sorting by floor
- `src/lib/planner/*`
  - bed limits (isolation cap and effective bed count)
  - bed-aware area rules and minimum-area assessment
  - floor rules, basement/parking restrictions and oxygen storage placement
  - site capacity: footprint, allowed floor count, parking/basement exclusions, extension allowance
  - accessibility summary
  - design requirements and infection-control resolution
- `src/lib/planner.ts`
  - building summary totals
  - bill of materials aggregation and ordering
  - service summary and schedule calculations
  - university coverage
- `src/components/planner/state/building-reducer.ts`
  - room/asset/service mutations
  - floor/type rules
  - staffing actions: assign, include, remove, override, reset
  - oxygen external compound and volume handling
- `src/components/planner/state/building-migrations.ts` and `building-storage.ts`
  - version migration into current plan shape
  - staffing defaults and room department overrides
  - storage parse/reject/reset behaviour
- `src/lib/service-codes.ts`
- `src/lib/staffing-data/validation.ts`
- catalog invariant tests (one file, not per room/asset):
  - unique IDs
  - recommended setup asset references exist
  - every room maps to a staffing department
  - every bed-bearing room has a bed class
  - preset room template references exist
  - asset price/source coverage matches catalog IDs

### Planner UI — should have

- `StaffingWorkspace` / `StaffingDepartmentDetail`
  - add a department without rooms
  - resolve an unassigned room
  - reassign a room to another department
  - edit staff count and see FTE update
  - reset line, department and all overrides
- `StaffingOverviewCard` / `StaffingOverviewContent`
  - read-only: no inputs/actions that mutate
  - edit action callback fires
  - unassigned room warning and included rooms/staff render
- `RoomSettings` and `RoomStaffingField`
- `AssetPicker` and `QuantityStepper`
- `PlannerSummary` tabs and summary cards
- `PlannerStepNav` / `PlannerStepFooter`
- `FloorStep` / `RoomWorkspace` selection and remove flows
- `BuildingPlanner` save/load/reset smoke paths where practical

### Server/admin/report — should have

- `src/lib/plans/report.ts`: report totals, staffing room lists, unassigned rooms, BOM and service mapping
- `src/lib/plans/pdf-document.tsx`: Node-environment smoke test rendering to a buffer; avoid brittle full-PDF layout snapshots
- `src/lib/planner-plans.ts`: normalization and summary parsing
- `src/lib/planner-plan-service.ts` and admin plan actions: mocked Prisma happy/error/authorization paths
- contact form validation/action
- admin entity form validation and error display

### Explicitly no dedicated unit tests

- `src/app/**/page.tsx` async Server Components (cover via build + Playwright)
- static layouts/headers/footers/marketing copy
- icons, logo, theme menu
- `types.ts` (type-only)
- Prisma generated client/schema
- Tailwind/CSS/config files
- large static data lists unless covered by catalog invariant tests
- trivial presentational wrappers (`Badge`, `Button`, `Input`, `Field`, `EmptyState`, `Disclosure`)

## A5. Testing phase tracker

### Phase T0 — Baseline and decisions

- [x] Confirm Node strategy: stay on Node 20 with `vitest@4` + `jsdom@27`.
- [x] Confirm Playwright/E2E is deferred to a follow-up branch.
- [x] Confirm coverage expectation: focus on core logic, not repo-wide 100%. Implemented as scoped coverage over core logic, routes, report, loading/error primitives and planner state with global thresholds (statements/lines/functions 90, branches 80).
- [x] Record test conventions and commands in `AGENTS.md` and `README.md`.
- [x] Verify current `npm run lint`, `npx tsc --noEmit`, `npm run build` baseline.

### Phase T1 — Test harness

- [x] Install dev dependencies.
- [x] Add `vitest.config.mts`, `vitest.setup.ts`, `tests/stubs/server-only.ts`.
- [x] Add `test`, `test:watch`, `test:coverage` scripts.
- [x] Add `tests/factories/planner.ts` and lean catalog fixtures.
- [x] Add one pure-function smoke test and one component smoke test.
- [x] Verify tests run without a live database or `.env` values.

### Phase T2 — Pure domain tests

- [x] Add `staffing.test.ts` covering overrides, totals, rooms, manual inclusion and unassigned rooms.
- [x] Add tests for bed limits, bed-area rules, floor rules, oxygen storage and site capacity.
- [x] Add tests for accessibility, design requirements, infection control and planner summaries.
- [x] Add service-code tests.
- [x] Add catalog invariant test suite.
- [x] Ensure all tests use deterministic fixtures and no wall-clock/random dependencies.

### Phase T3 — State, migrations and persistence

- [x] Add reducer tests for room/floor/asset/service/staffing actions.
- [x] Add migration tests for older storage versions and current staffing shape.
- [x] Add storage read/write/reset tests with mocked `localStorage`.
- [x] Add `normalizePlanPayload` and saved-plan summary tests with `next/headers` mocked where needed.
- [x] Add mocked-Prisma tests for plan save/update/conflict/ownership paths.

### Phase T4 — Planner component tests

- [x] Add StaffingWorkspace and StaffingDepartmentDetail tests.
- [x] Add StaffingOverviewCard/Content read-only and navigation tests.
- [x] Add RoomSettings, RoomStaffingField, AssetPicker and QuantityStepper tests.
- [x] Add PlannerSummary tabs, step nav/footer and floor/room selection tests.
- [x] Add placeholder/loading/error component tests from Part B.

### Phase T5 — Report, PDF and admin tests

- [x] Add `buildPlanReport()` tests including staffing rooms and unassigned rooms.
- [x] Add PDF render smoke test in Node environment.
- [x] Add admin plan detail/edit rendering or data-mapping tests where practical.
- [x] Add admin record CRUD action validation tests with mocked Prisma.
- [x] Add contact form validation tests.

### Phase T6 — E2E safety net (deferred — not in this branch)

- [ ] Deferred to a follow-up branch: install/configure Playwright.
- [ ] Deferred: planner save-to-admin-to-PDF E2E flow.
- [ ] Deferred: E2E for 404 and route-level error boundaries.

### Phase T7 — Documentation, coverage and CI

- [x] Add scripts and test guidance to `AGENTS.md` / `README.md`.
- [x] Configure coverage focus and sensible thresholds for core logic.
- [x] Document when to write unit vs component tests (and when to defer to future E2E).
- [x] Run final verification:
  - [x] `npm run lint`
  - [x] `npx tsc --noEmit`
  - [x] `npm run test`
  - [x] `npm run test:coverage`
  - [x] `npm run build`

### Testing exit criteria

- Core planner calculations, state transitions, migrations and report generation have meaningful coverage and edge-case tests.
- Interactive planner components are covered through user-visible behaviour.
- `npm run test` is fast, deterministic and requires no live database.
- Tests are not duplicated for trivial wrappers, static pages or generated code.

---

# Part B — Error and Loading Resilience Across the Application

## B1. Current audit

Existing shared/root files:

- `src/app/error.tsx` — root route error boundary with retry/digest, uses `ErrorState`.
- `src/app/global-error.tsx` — last-resort root layout failure with own html/body.
- `src/app/not-found.tsx` — branded 404 used by unmatched routes and `notFound()`.
- `src/app/loading.tsx` — generic `PageSkeleton`.
- `src/components/error-state.tsx` — shared error presentation and digest reader.
- `src/components/skeleton.tsx` — generic, listing and planner skeletons.

Existing route fallbacks:

- `src/app/facilities/loading.tsx` — uses `ListingSkeleton`.
- `src/app/planner/loading.tsx` — uses `PlannerSkeleton`; `/planner/hotels` and `/planner/universities` are nested under `/planner`.
- `src/app/facilities/[slug]/page.tsx` — inline `<Suspense fallback={<FacilityDetailSkeleton />}>`.
- `src/components/planner/planner-shell.tsx` — inline Suspense fallback for saved-plan loading.
- Admin routes — each page/layout uses inline `<Suspense>` wrappers around request-time (`connection()`) boundaries with local loading components.

Identified gaps:

- No contextual `error.tsx` for planner, facilities or admin route groups.
- No route-level `loading.tsx` for `/contact` or `/facilities/[slug]`.
- No shared `admin/loading.tsx`; admin loading is spread across inline fallback components and plain text.
- Loading/error UI is not centralized: skeleton styles are split between `components/skeleton.tsx`, `facility-detail-skeleton.tsx` and admin page-local helpers.
- Skeleton accessibility treatment is inconsistent (some have `role="status"`/`sr-only`, some only pulse divs).
- No consistent route-specific recovery actions (e.g. planner vs admin vs public site).
- Error boundary copy is generic at root and cannot be customized per area without duplicating `ErrorState`.

## B2. Unified and customizable design

### Shared loading layer

Create a shared loading toolkit (keep existing public exports as re-exports during migration to avoid breaking imports):

- `src/components/loading/skeleton.tsx`
  - `Skeleton` primitive
  - `SkeletonGroup` with `role="status"`, `aria-live="polite"` and `sr-only` label
- `src/components/loading/route-skeletons.tsx`
  - `PageSkeleton`
  - `ListingSkeleton`
  - `FacilityDetailSkeleton` (move/consolidate existing `facility-detail-skeleton.tsx`)
  - `ContactSkeleton`
  - `PlannerSkeleton`
  - `PlannerWorkspaceSkeleton`
  - `AdminShellSkeleton`
  - `AdminOverviewSkeleton`
  - `AdminListSkeleton`
  - `AdminFormSkeleton`
  - `AdminPlanDetailSkeleton`

Design rules:

- Every skeleton mirrors the real container width and card/table shape.
- Every loading region exposes an assistive status label via `SkeletonGroup` or equivalent.
- Keep skeleton animations subtle (`animate-pulse`), using existing tokens only.
- Route `loading.tsx` files stay thin wrappers choosing the appropriate skeleton.
- Keep inline Suspense fallbacks where `connection()`/request-time reads require a local boundary; replace their custom markup with shared skeletons instead of removing the boundary.

### Shared error layer

Keep and extend the existing shared primitives:

- `src/components/error-state.tsx`
  - Keep `ErrorState` and `readErrorDigest`.
  - Optional additive props for customization: `eyebrow`, `icon`, `secondaryAction`/link labels, compact variant if needed.
- New `src/components/not-found-state.tsx`
  - Shared 404 layout extracted from `app/not-found.tsx` with customizable eyebrow, title, description, primary/secondary actions.
  - Used by root public 404 and `admin/not-found.tsx`.
- New `src/components/route-error.tsx` (client component)
  - Shared wrapper that logs the error, reads the digest and renders `ErrorState`.
  - Accepts route-specific props: `title`, `description`, `homeLabel`, `homeHref`, optional `eyebrow`, optional additional action links.
  - Keeps route `error.tsx` files as tiny configuration wrappers; no duplicated retry logic.
  - Preserve Next.js 16 `retry` prop convention used by current `app/error.tsx` and `global-error.tsx`.

Route-specific customization map:

| Area | Error title / copy | Primary actions | Loading variant |
| --- | --- | --- | --- |
| Root/public site | Something went wrong | Try again, Back to home | `PageSkeleton` |
| Facilities | Facility plans could not load | Try again, Browse facilities | `ListingSkeleton` / `FacilityDetailSkeleton` |
| Planner | Planner could not load | Try again, Back to planner selector / home | `PlannerSkeleton` / `PlannerWorkspaceSkeleton` |
| Contact | Contact page could not load | Try again, Back to home | `ContactSkeleton` |
| Admin | Admin page could not load | Try again, Back to admin overview | `AdminShellSkeleton` / admin variants |
| Global root layout | Application could not load | Try again, Back to home (own document) | N/A |

Guardrails:

- `error.tsx` and `global-error.tsx` must be Client Components (`"use client"`).
- `global-error.tsx` must keep its own `<html>`/`<body>`, global stylesheet import and theme script.
- Do not add `dynamic`, `revalidate`, `fetchCache` or `dynamicParams` segment configs.
- Do not expose raw server error messages; keep showing digest reference only.
- Error boundaries are for render/data failures; form action validation remains inline banners/toasts.
- `api/plans/[id]/pdf` stays non-React and keeps text/HTTP error responses (404/500); add tests rather than loading/error components.

## B3. Route coverage matrix

| Route/segment | Existing | Planned change |
| --- | --- | --- |
| `/` root | `loading.tsx`, `error.tsx`, `global-error.tsx`, `not-found.tsx` | Refactor `app/error.tsx` to thin `RouteError` wrapper; keep root skeleton generic |
| `/facilities` | `facilities/loading.tsx` inherits root error | Keep `loading.tsx` using shared `ListingSkeleton`; add `facilities/error.tsx` |
| `/facilities/[slug]` | Inline Suspense + `FacilityDetailSkeleton` | Add `facilities/[slug]/loading.tsx` using shared skeleton; keep inline Suspense for params-boundary streaming; error caught by facilities boundary |
| `/contact` | Async contact details, no dedicated loading/error | Add `contact/loading.tsx` (`ContactSkeleton`) and `contact/error.tsx` |
| `/planner/hospitals` | `planner/loading.tsx`, inline saved-plan Suspense | Consolidated skeleton; added `planner/error.tsx`; replaced inline fallback with shared skeleton; `/planner` redirects here |
| `/planner/hospitals/[section]` | Planner page was single-step-state only | Section route renders the same planner with the URL step active; unknown sections show the public 404 |
| `/planner/hotels`, `/planner/universities` and their `[section]` routes | Covered by `/planner/loading.tsx` | Confirm inherited boundary in build; no separate error/loading files needed because copy is shared |
| `/admin` | Inline Suspense in `admin/layout.tsx`, plain text loading | Add `admin/loading.tsx` with `AdminShellSkeleton`; keep layout Suspense for guard/connection boundary |
| `/admin/[entity]`, `/new`, `/[id]` | Inline Suspense fallbacks per page | Replace local loading markup with shared admin skeletons; add `admin/error.tsx` |
| `/admin/plans` | Inline Suspense fallback | Use shared admin list skeleton; optional route `loading.tsx` if navigation transitions need it |
| `/admin/plans/[id]`, `/edit` | Inline Suspense fallbacks | Replace with shared detail/form skeletons; error caught by admin boundary |
| Admin invalid entity / missing record | Root public 404 | Add `admin/not-found.tsx` using `NotFoundState`: "Record not found" with links to admin overview and saved plans; rendered inside AdminShell |
| Admin disabled (`/admin` with dashboard closed) | `notFound()` in `admin/layout.tsx` | Must keep resolving to root public `app/not-found.tsx` without admin chrome; add manual/E2E check later |
| `/api/plans/[id]/pdf` | 404/500 text responses | No UI files; add route/service tests |
| Unknown public routes | Root `not-found.tsx` | Keep public 404; refactor to shared `NotFoundState` |

## B4. Resilience phase tracker

### Phase R0 — Audit and shared contracts

- [x] Confirm route tree, which routes are async/request-time and which loading boundaries are required.
- [x] Decision: add admin-specific `admin/not-found.tsx` inside the admin shell.
- [x] Verify Next 16 boundary behaviour: `notFound()` thrown in `admin/layout.tsx` (admin disabled) resolves to the public root 404 without admin chrome, while `notFound()` thrown in admin pages (invalid entity / missing plan) renders `admin/not-found.tsx` inside `AdminShell`. With `cacheComponents`, streamed not-found responses can return HTTP 200 with `noindex`; verified in a production build with `ADMIN_DASHBOARD_OPEN` unset and `true`.
- [x] Define TypeScript props for shared `RouteError`, `NotFoundState` and skeleton components.
- [x] Record accessibility requirements (`role="alert"`, `role="status"`, `sr-only` labels, focus-visible styles).

### Phase R1 — Shared loading toolkit

- [x] Create `src/components/loading/skeleton.tsx` with base primitives.
- [x] Create `src/components/loading/route-skeletons.tsx` with public, planner and admin variants.
- [x] Migrate existing `components/skeleton.tsx` consumers or re-export for compatibility.
- [x] Consolidate `facility-detail-skeleton.tsx` into the shared toolkit.
- [x] Ensure all skeletons are accessible and use existing design tokens.

### Phase R2 — Shared error toolkit

- [x] Add `src/components/not-found-state.tsx` and refactor `src/app/not-found.tsx` to use it.
- [x] Add `src/components/route-error.tsx` client wrapper around `ErrorState`.
- [x] Refactor `src/app/error.tsx` and `src/app/global-error.tsx` to use shared logic where possible.
- [x] Keep digest display, logging and retry behaviour unchanged.
- [x] Add optional copy/action customization without breaking existing root error UI.

### Phase R3 — Route-level loading and error coverage

- [x] Update `facilities/loading.tsx`; add `facilities/error.tsx` and `facilities/[slug]/loading.tsx`.
- [x] Add `contact/loading.tsx` and `contact/error.tsx`.
- [x] Add `planner/error.tsx`; replace planner-shell inline fallback with shared skeleton.
- [x] Add `admin/loading.tsx`, `admin/error.tsx` and `admin/not-found.tsx`; replace inline admin loading components with shared skeletons.
- [x] Verify `admin/not-found.tsx` renders inside AdminShell for invalid entity keys and missing saved plans, and verify disabled admin still returns root public 404 without admin chrome.
- [x] Verify async admin pages still render and stream under `cacheComponents`/`partialPrefetching`.
- [x] Confirm `npm run build` succeeds with all route files and no forbidden segment configs.

### Phase R4 — Tests for error/loading behaviour

- [x] Test `ErrorState`: retry callback, digest display, home link, accessible alert role.
- [x] Test `readErrorDigest` for known/unknown error shapes.
- [x] Test `RouteError` customization and logging.
- [x] Test `NotFoundState` custom actions and copy.
- [x] Test loading skeletons for status role and accessible label (not pixel snapshots).
- [x] Add component tests for route-specific error wrappers where practical.
- [x] Manual verification: unknown public URL, disabled admin `/admin`, enabled admin invalid `/admin/unknown`, enabled admin missing saved plan.

### Phase R5 — Verification and documentation

- [ ] Manually verify loading states with throttled network / slow data reads. (Not performed in this environment; route skeletons are covered by component tests and production build.)
- [x] Manually trigger or test route errors and confirm retry preserves layout and shows digest. (Covered by `src/components/resilience.test.tsx` route boundary tests.)
- [ ] Verify dark mode, mobile stacking and keyboard focus on error/loading screens visually. (Accessibility roles/labels and focus-visible classes are covered by tests; visual pass not performed.)
- [x] Update `AGENTS.md` / `README.md` with the shared loading/error conventions.
- [x] Run `npm run lint`, `npx tsc --noEmit`, `npm run test` and `npm run build`.

---

# Part C — Unique Route Identity and Permission-Ready Architecture

## C1. Why this comes first

Roles and permissions will later be assigned per route/feature, including:

- Public pages and API endpoints
- Planner verticals, planner steps and planner actions
- Sidebar/site navigation, planner switcher, admin nav groups and summary/menu items
- Every admin entity and its create/edit/delete routes
- Saved-plan actions and PDF export

If routes, menu hrefs, planner step IDs and permission strings remain scattered across components, adding roles later will force a refactor of layout, navigation and tests. Define the **unique route/feature identity and permission contract first**, then write route/nav/permission tests against that stable contract.

Full auth and role-assignment UI can be added later; this branch prepares the architecture and guards so the later work is additive.

## C2. Current route/navigation surfaces to audit

- Public pages: `/`, `/facilities`, `/facilities/[slug]`, `/contact`
- Planners: `/planner`, `/planner/hotels`, `/planner/universities`
- Planner steps (client-side, not separate URLs): `site`, `floors`, `rooms`, `staffing`, `fitout`, `review`
- Planner summary tabs and actions: summary tabs, save/complete, reset, load example, PDF download
- Admin pages: `/admin`, `/admin/[entity]`, `/admin/[entity]/new`, `/admin/[entity]/[id]`, `/admin/plans`, `/admin/plans/[id]`, `/admin/plans/[id]/edit`
- API: `/api/plans/[id]/pdf`
- Navigation/menu surfaces: `SiteHeader`/`SiteNav`/`SiteFooter`, `PlannerSwitcher`, `PlannerStepNav`, `PlannerSummary` tabs, `AdminShell`/`AdminNav` groups, admin entity links
- Server Actions/mutations: admin record actions, admin plan actions, planner save/load actions, contact submission

Because `/admin/[entity]` is one filesystem route serving many entities, and planner steps are not URL routes, permission keys must be assigned to **concrete route/feature entries**, not inferred from `pathname` alone.

## C3. Proposed route registry contract

Create one source of truth, for example `src/lib/routes/registry.ts` (exact path to be confirmed during audit):

```ts
export type AppRouteKind =
  | "page"
  | "api"
  | "action"
  | "planner-step"
  | "admin-entity";

export interface AppRouteDefinition {
  /** Stable unique identifier, e.g. "planner.hospital", "admin.entity.rooms". */
  id: string;
  /** Canonical path or path pattern; unique across the registry. */
  pattern: string;
  kind: AppRouteKind;
  parentId?: string;
  /** Placeholder permission key; role-to-permission mapping arrives later. */
  permission: string;
  /** Whether the route is available without authentication/permission. */
  public: boolean;
  /** Optional navigation metadata so menus derive from the same entry. */
  nav?: {
    label: string;
    group?: string;
    icon?: IconName;
    order: number;
    hidden?: boolean;
  };
}
```

Design rules:

- **Unique IDs**: every route/feature/admin entity/planner step has one unique stable ID.
- **Unique paths/patterns**: canonical paths do not collide; dynamic routes are normalized; redirects/legacy URLs map to canonical route IDs.
- **Route-specific permissions**: every entry declares a permission key. Later roles map to permission keys without changing route IDs or components.
- **Admin entities**: generated from the admin entity registry so each entity has a unique route and entity-scoped permission (e.g. `admin.entity.rooms.read`, `.create`, `.update`, `.delete`).
- **Planner steps/actions**: use feature-route IDs (e.g. `planner.step.staffing`, `planner.action.save`) even though they are not URL routes; each carries a permission key.
- **Navigation derives from the registry**: header/sidebar/admin/planner menu items reference route IDs and use shared visibility helpers. No duplicated hard-coded href/label/permission definitions in components.
- **Defense in depth**: hiding a menu item is not security. When roles arrive, enforce permissions in server layouts/pages, route handlers, Server Actions and planner server actions/API calls using the same route IDs.
- **Existing admin guard preserved**: `isAdminDashboardEnabled()` remains intact until real authentication is introduced; admin 404 behaviour must stay as planned in Part B.
- **Testable invariants**: route IDs/paths unique, every nav item resolves to a registered route, every planner step is registered, every admin entity has a route and permission key, and every routable surface is classified public or protected.

For this branch, remember:

- Do not assign final role names yet; define permission keys and an injectable permission-check contract.
- Preserve all current URLs and behaviour.
- Keep route metadata serializable if it needs to be consumed by Client Components (icons as strings, not components/functions).

## C4. Access/route phase tracker

### Phase A0 — Route and action inventory

- [x] Enumerate every page, dynamic route, API route, Server Action, planner step, planner action, admin entity and navigation/menu item. (Encoded in `src/lib/routes/registry.ts` and enforced by `src/lib/routes/route-coverage.test.ts`.)
- [x] Map current URLs, aliases, redirects and `notFound()` paths to canonical routes.
- [x] Identify client-only feature routes (planner steps, summary tabs) that need feature IDs/permission keys.
- [x] Document the inventory in this plan or an adjacent implementation note.

### Phase A1 — Route registry foundation

- [x] Add `src/lib/routes/registry.ts` with types, route entries and lookup helpers (`getRouteById`, `getRouteByPattern`, route matching/canonicalization).
- [x] Generate unique routes for public pages, planner verticals/steps/actions, admin overview/plans/entities and API routes.
- [x] Add uniqueness validation tests before wiring navigation.
- [x] Add a permission-check contract/policy placeholder (e.g. `canAccessRoute(routeId, context)`) with default behavior matching today's app.

### Phase A2 — Permission keys and guard hooks

- [x] Assign stable, namespaced permission keys for pages, API routes, Server Actions, planner steps/actions and admin entity CRUD.
- [x] Add shared guard helper(s) for server layouts/pages, route handlers and Server Actions (initially pass-through/public or existing admin guard; ready for role policy later). Planner save/complete actions guard by `input.vertical`.
- [x] Prepare navigation visibility helper so sidebar/menu items can later be filtered by route permission without changing components.
- [x] Ensure no permission strings are duplicated across components, actions or API handlers.

### Phase A3 — Migrate navigation and menus to registry

- [x] Site header/footer/nav links derive from route registry entries.
- [x] Planner switcher, planner step nav and summary tabs use registered route/feature IDs.
- [x] Admin nav groups and admin entity links derive from registry/admin entity entries.
- [x] Ensure active-state logic uses canonical route IDs/patterns.
- [x] Keep current visual design and copy unchanged while moving metadata.

### Phase A4 — Route/permission readiness tests

- [x] Registry tests: unique IDs, unique canonical paths/patterns, valid parent references, no duplicate nav order conflicts.
- [x] Route coverage test: every app page/API handler/known Server Action/planner step/admin entity is represented in the registry or intentionally exempt.
- [x] Navigation tests: every header/footer/sidebar/planner/admin menu item references a valid route ID; permission-based hidden/visible filtering works with a stub policy.
- [x] Planner tests: all six steps have unique IDs, correct order, registered permission keys and progress/next-task mappings; vertical variants preserve unique route IDs.
- [x] Admin tests: every admin entity gets a unique route and permission key; entity nav derives from registry; disabled admin still shows public 404.
- [x] Guard contract tests: public route allowed; protected route denied without permission; server-side guard cannot be bypassed by hiding nav.
- [x] Future role tests: once role/permission storage exists, extend these tests rather than rewriting route/nav contracts.

### Phase A5 — Documentation and verification

- [x] Document route registry and permission conventions in `AGENTS.md`/`README.md`.
- [x] Confirm `npm run lint`, `npx tsc --noEmit`, `npm run test` and `npm run build`.
- [x] Manually verify existing URLs, planner verticals/steps, admin links and 404/loading/error behaviour remain unchanged. (Production smoke-checked `/planner` redirect, planner pages, public/disabled-admin/enabled-admin 404s and admin streaming.)

## C5. Recommended sequencing

1. **Now**: finalize this plan with the route/permission-readiness work included.
2. **First implementation**: complete route identity + permission-ready registry foundation (Phases A0–A3) before writing route/navigation/permission tests.
3. **In parallel where safe**: install the Vitest harness and write pure planner logic tests (staffing, reducer, migrations, site/bed/floor rules, report) because those do not depend on route identities.
4. **After registry foundation**: write registry, navigation, planner-step, admin-route and guard contract tests, then component tests for UI/menus/error/loading.
5. **Later**: add real roles/permissions on top of the registry and guard hooks; add Playwright/E2E on a follow-up branch.

Do not start route/navigation/admin-menu permission tests before the registry exists; they would assert temporary hard-coded hrefs and need rewriting.

---

# Combined Delivery Order

1. **Milestone 0 — Route/permission foundation**: Part C Phases A0–A3 (unique route registry, permission keys, guard/navigation contracts).
2. **Milestone 1 — Harness + shared resilience primitives**: Phase T0 + T1 + R0 + R1/R2 foundation.
3. **Milestone 2 — Core safety + registry tests**: Phase T2 + T3 + A4 registry/route/nav tests + R3 route-level error/loading files.
4. **Milestone 3 — UI and outputs**: Phase T4 + T5 + R4.
5. **Milestone 4 — Hardening**: Phase T7 + R5 + Phase A5 documentation (Playwright deferred).

# Verification Commands

```bash
npm run lint
npx tsc --noEmit
npm run test
npm run test:coverage
npm run build
```

# Resolved Decisions

- Shared planner `loading.tsx`/`error.tsx` boundaries cover all three verticals; no per-vertical route files were needed because copy is shared. Admin inline loading components were replaced with shared skeletons, and `admin/plans` inherits the admin boundary.
- Permission keys use namespaced `area.route.action` keys and the registry lives at `src/lib/routes/registry.ts` as a static TypeScript module.
- Planner steps, summary tabs and actions each have vertical-scoped permission entries (for example `planner.healthcare.step.staffing`, `planner.hospitality.summary.costs`, `planner.universities.action.save`). Vertical prefixes use `healthcare`, `hospitality` and `universities`. Each step also has a concrete URL under its vertical (`/planner/<vertical>/<step>`) backed by a `[section]` page, and planner sidebar navigation syncs that URL with `pushState`/`popstate` while the admin editor keeps its admin URL.
- Admin entities are expanded per `ADMIN_ENTITY_KEYS` (`admin.entity.<key>.read|create|update|delete`), and route coverage tests compare them against app route files and Server Action exports.
- Coverage is scoped to core logic/state/routes/report/resilience with thresholds of 90% statements/lines/functions and 80% branches.
- Disabled production admin returns the public root 404 (streamed with `noindex` under `cacheComponents`); enabled admin invalid entities/missing plans show the admin-scoped 404 inside `AdminShell`.
- Manual throttled-loading and visual dark-mode/mobile keyboard checks remain follow-up verification; automated component tests and `npm run build` cover the implemented behaviour.

# Settled Decisions

- Stay on Node 20 with Vitest 4 + jsdom 27.
- Playwright/E2E deferred to a follow-up branch.
- Add `admin/not-found.tsx` inside the admin shell, with verification that disabled-admin 404 remains the public root 404.
- Routes/features must have unique stable route IDs and permission keys; route/permission foundation is implemented before route/navigation/permission tests, while pure planner logic tests can run in parallel.
