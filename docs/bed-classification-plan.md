# Bed classification and effective bed counts — phased plan and tracker

Status: implemented; automated and data-level verification complete
Owner: JoeHealthPlan
Last updated: 2026-12-15

## Goal

Give the planner a classified bed count instead of a single template-only total.

- Each placed room has an effective bed count and an effective bed class.
- A room template owns the default count and default class.
- A saved plan can override the count and class per room.
- A bed class can be included in the headline bed figure or shown separately.
- Hospital classes cover internal, ICU, CCU, PICU, emergency and
  observation/reception beds, plus typed incubators.
- Nursery bassinets are **not** in the headline total but remain visible as a
  separate figure when present.
- Hotel guest beds use the same model with a single `guest-bed` class.

## Locked decisions

| Decision | Choice |
| --- | --- |
| Effective bed count | `room.bedCount ?? template.patientBeds` |
| Effective bed class | `room.bedClassId ?? template.defaultBedClassId` |
| Zero beds | `0` is a valid override and never falls back to the template |
| Headline figure | Sum of classes with `includeInBedCount = true` |
| Emergency beds | Included in the headline figure |
| Observation / reception beds | Included in the headline figure |
| PICU beds | Included in the headline figure |
| Incubator types | Included in the headline figure |
| Nursery bassinets | Excluded from the headline figure, shown separately |
| Surgical recovery | Excluded by default, shown separately; admin can change |
| Procedure / treatment / staff spaces | Excluded by default, shown separately |
| Class scope | One bed class per placed room in this phase |
| Storage | Bump planner storage version to 15 |
| Admin persistence | Seed-owned, consistent with the existing catalog |

## Data model

### `BedClass`

- `id` (stable kebab-case)
- `vertical` (`healthcare` | `hospitality`)
- `name`
- `shortName`
- `group` (`inpatient`, `critical-care`, `maternal`, `pediatric`,
  `nursery`, `incubator`, `emergency`, `observation`, `recovery`,
  `treatment`, `procedure`, `staff`, `guest`, `other`)
- `includeInBedCount`
- `unitLabel` (`bed`, `incubator`, `bassinet`, `space`, etc.)
- `description?`
- `sortOrder`

### Room / plan fields

- `RoomTemplate.defaultBedClassId?`
- `RoomTemplate.patientBeds` remains the template default
- `PlacedRoom.bedCount?`
- `PlacedRoom.bedClassId?`

### Summary output

- `includedBeds` — headline total
- `allBedSpaces` — every classified or unclassified bed/space
- `excludedBedSpaces`
- `unclassifiedBeds`
- `byClass[]` — count by class, with included flag and unit label
- `byGroup[]` — group subtotals

## Phase 1 — types, catalog data and seed

- [x] Add `BedClass`, `BedClassGroup`, `BedSummary` types.
- [x] Add `PlannerCatalog.bedClasses`.
- [x] Add room/template bed class fields.
- [x] Add healthcare bed-class catalogue and room mapping.
- [x] Add hospitality `guest-bed` / `first-aid-bed` classes and mapping.
- [x] Validate every room with beds has a class; validate vertical and IDs.
- [x] Add Prisma `BedClass` model and `RoomTemplate.defaultBedClassId`.
- [x] Create and apply the migration.
- [x] Seed classes and template defaults.

## Phase 2 — pure planner logic

- [x] Add `src/lib/planner/beds.ts`.
- [x] Add effective count/class helpers.
- [x] Add `summarizeBeds()`.
- [x] Replace template-only bed sums in `calculateBuildingSummary()`.
- [x] Add room badge formatting helpers.
- [x] Export from `src/lib/planner/index.ts`.

## Phase 3 — planner state and UI

- [x] Add `bedCount` / `bedClassId` to `PlacedRoom`.
- [x] Bump storage version to 15 and normalise both fields.
- [x] Add reducer actions and hook actions.
- [x] Add bed-count and bed-class controls to room settings.
- [x] Show effective class and count on room badges.
- [x] Use included beds on floor summaries.
- [x] Add bed classification summary card to the Capacity tab.
- [x] Update building summary card with included/all bed figures.
- [x] Keep vertical-aware wording: patient beds vs guest beds.
- [x] Show excluded classes separately, including nursery bassinets.
- [x] Show an unclassified warning when a room has beds but no class.

## Phase 4 — admin

- [x] Add `Bed classes` entity with CRUD.
- [x] Add bed-class group options and labels.
- [x] Add room-template default bed class selector.
- [x] Rename the room-template count field to “Default beds”.
- [x] Validate that the selected class belongs to the same planner.
- [x] Invalidate `planner-catalog` tags after saves.
- [x] Add the entity to admin keys, registry and navigation.

## Phase 5 — data access and docs

- [x] Return `bedClasses` and `defaultBedClassId` from `getPlannerCatalog()`.
- [x] Map Prisma records to serializable domain objects.
- [x] Update `AGENTS.md` and this tracker.
- [x] Document the seed-owned caveat.

## Phase 6 — verification

- [x] Override a room count; summary and floor totals update.
- [x] Set a room count to `0`; it stays zero.
- [x] Override a room class; summary reclassifies it.
- [x] Add a nursery; bassinets appear separately and not in the headline.
- [x] Add an incubator room; it appears in the headline under incubators.
- [x] Emergency, observation/reception and PICU count in the headline.
- [x] Reload restores overrides; reset restores template defaults.
- [x] Hotel guest beds and first-aid bed behave correctly.
- [x] Admin bed-class edits refresh the planner catalog.
- [x] `npx tsc --noEmit`
- [x] `npm run lint`
- [x] `npm run build`

## Verification notes

- `npm run db:seed` created 21 healthcare bed classes and 2 hospitality bed
  classes, and reported no room template with beds but no default class.
- A data-level probe confirmed the hospital headline includes ICU, PICU,
  emergency and conventional incubator beds, excludes the 6 nursery bassinets
  and shows excluded/staff/procedure/treatment spaces separately.
- The hotel probe produced 4 guest beds from a king room plus a 3-bed family
  room, with the first aid bed shown separately.
- Reducer and migration probes confirmed that a saved `0` survives, a class
  override is preserved, reset removes both overrides, and storage version 15
  normalises the fields.

## Follow-ups

- A room currently has one bed class. If a NICU bay needs several incubator
  types in the same room, add a future `bedAllocations` array rather than
  overloading `bedClassId`.
- The bed-class catalogue is seed-owned, matching the rest of the planner
  catalog. Admin edits are replaced by `npm run db:seed`.
