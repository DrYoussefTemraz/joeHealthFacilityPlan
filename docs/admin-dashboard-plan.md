# Admin dashboard — phased plan and tracker

Goal: give the single admin user full CRUD over the reference data that powers
the public site and both planners, starting with the content and catalog tables
and growing gradually to the large compliance tables.

## Decisions (agreed)

| Topic | Decision |
| --- | --- |
| First scope | Core content + planner catalog: facilities, zones, projects, review requests, assets, bed classes, rooms |
| Authentication | No login for now. Single admin assumed. Production is closed unless `ADMIN_DASHBOARD_OPEN=true`. |
| API style | Server Components + Server Actions only. No REST endpoints yet. |
| `db:seed` | Catalog is still regenerated wholesale by `npm run db:seed`; the dashboard warns and the policy is revisited later. |
| New dependencies | None. Validation, forms and pagination are hand-rolled. |

## Conventions

- Routes live under `/admin`; there is no link in the public header/footer.
- `/admin/[entity]` is a generic list/detail route driven by
  `src/lib/admin/registry.ts`.
- Admin reads are never cached. They call `connection()` before querying so the
  dashboard shows current Postgres state under `cacheComponents`.
- Admin pages and components never import Prisma directly. Uncached reads and
  mutations live in `src/lib/admin/entities/*` and `src/lib/admin/stats.ts`; this
  is the deliberate exception to the public `src/lib/data.ts` accessors.
- Every mutation calls `updateTag` for the public tags it affects
  (`facilities`, `projects`, `facility-<slug>`, `planner-catalog-<vertical>`).
- Primary keys and `vertical` are create-only. Editing uses the stable id.
- Money is stored in cents; capital-project budgets and asset unit costs are
  edited in USD and converted. Areas stay in square meters. Review-request
  status values are `new`, `in-review`, `closed`.
- Forms are descriptor-driven (`AdminField`) and fully controlled on the client
  so conditional editors (room setup) can react to category/vertical changes.

## Implementation map

| Path | Purpose |
| --- | --- |
| `src/app/admin/layout.tsx` | Request-time shell, production guard, `noindex` metadata |
| `src/app/admin/page.tsx` | Overview: counts, security notice, recent review requests |
| `src/app/admin/[entity]/page.tsx` | Generic list with search, filters and pagination |
| `src/app/admin/[entity]/new/page.tsx` | Generic create screen |
| `src/app/admin/[entity]/[id]/page.tsx` | Generic edit/delete screen |
| `src/app/admin/actions/record.ts` | Save/delete Server Actions and `updateTag` |
| `src/lib/admin/registry.ts` | Entity registry used by routes and navigation |
| `src/lib/admin/entities/*.tsx` | Prisma queries, mappings, columns and cache tags |
| `src/lib/admin/validation.ts` | FormData parsing, money/date/option validation |
| `src/lib/admin/types.ts` | Field, entity and form contracts |
| `src/components/admin/entity-form.tsx` | Controlled descriptor-driven form |
| `src/components/admin/room-setup-editor.tsx` | Recommended-setup repeater |
| `src/proxy.ts` | Real 404s for unknown admin paths and the production kill-switch |

## Phase 1 — core content and catalog

### Foundation

- [x] `docs/admin-dashboard-plan.md` with the phased tracker
- [x] `src/lib/admin/types.ts` — descriptors, entity contract, form state
- [x] `src/lib/admin/options.ts` — enum options and label helpers
- [x] `src/lib/admin/validation.ts` — FormData parsing and field errors
- [x] `src/lib/admin/registry.ts` + `src/lib/admin/entities/*`
- [x] Production guard and admin shell (`/admin`)
- [x] Dashboard overview: counts, recent review requests, shortcuts
- [x] Generic list page: search, filters, pagination, edit/delete actions
- [x] Generic create/edit form with controlled fields and error summary
- [x] Generic save/delete Server Actions with Prisma error mapping
- [x] Room setup repeater (asset + quantity, compatibility-filtered)

### Entities

- [x] Facilities — full CRUD; slug immutable after create; cascade warning
- [x] Zones — full CRUD; facility relation; facility cache tags
- [x] Capital projects — full CRUD; USD budget stored as `BigInt` cents
- [x] Assets — full CRUD; vertical/category filters; price provenance fields;
      `roomCategories` + `all` toggle
- [x] Bed classes — full CRUD; vertical-scoped groups, inclusion flag and unit
      labels; room templates expose a default bed class
- [x] Rooms — full CRUD; recommended setup repeater; iHFG fields (healthcare);
      default bed count and bed class
- [x] Review requests — list, status update, delete (no create)

### Guardrails and polish

- [x] `noindex` metadata for every admin route
- [x] Dashboard security notice (unauthenticated) and seed warning on catalog
      screens
- [x] Empty states, mobile layout, dark mode, focus states
- [x] `npm run lint`, `npx tsc --noEmit`, `npm run build`
- [x] Manual checks: CRUD a facility/zone/project/asset/room through the entity
      layer and the real Server Action; production guard returns 404
- [ ] Manual browser check: confirm `/planner`, `/planner/hotels` and
      `/facilities` refresh after an edit (tags are wired; needs a browser pass)

## Phase 2 — presets and services

- [ ] Building presets: floors, preset rooms, per-room asset overrides
- [ ] Service specialties, departments and category definitions
- [ ] Service templates: relation selects, filters, pagination, EGP charges
- [ ] Bulk delete / duplicate helpers where safe

## Phase 3 — compliance reference data

- [ ] IPC measures with repeatable sources; scope/room override validation
- [ ] Design requirements with repeatable sources; scope/section filters
- [ ] Regenerate coverage CSVs from the dashboard (or keep seed-only)

## Phase 4 — production readiness

- [ ] Users, roles and authenticated sessions (replace the open dashboard)
- [ ] Audit log for create/update/delete
- [ ] Optional REST API under `/api/admin` for integrations
- [ ] Non-destructive seed or DB-as-source-of-truth decision
- [ ] Export/import (CSV/JSON) before re-seeding

## Verification checklist

- [x] `/admin` overview renders counts that match Prisma Studio
- [x] List search and filters narrow results; pagination keeps query state
      (verified `/admin/assets?vertical=hospitality`, guest furniture and
      page clamping)
- [x] Create/edit/delete round-trips and returns to the list with a message
      (real Server Action POST returned 303 and created the row)
- [x] Invalid input shows per-field errors and preserves entered values
- [x] Deleting a facility/asset/room shows dependent-row warnings
- [ ] Editing an asset/room updates `/planner` and `/planner/hotels` after save
- [ ] Editing a facility/project updates `/facilities` after save
- [x] `/admin` returns 404 in production without `ADMIN_DASHBOARD_OPEN=true`
      (and 200 with it set)
