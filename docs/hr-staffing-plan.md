# HR staffing for the hospital and hotel planners

Status: implemented and verified (2026-12-24)
Owner: JoeHealthPlan
Last updated: 2026-12-24

## Goal

Add a staffing (HR) section to both planners and an admin workflow to manage
departments, roles and shift lines.

- Hospital planner: staffing per department, split into medical and
  non-medical roles.
- Hotel planner: staffing per department using a standard hotel organisation
  chart.
- FTE is always calculated from full-time and part-time shift lines. It is
  never typed manually.
- The full-time week is **48 hours**.
- The admin dashboard owns the baseline. A saved building plan can override
  the staff count per shift line.
- Services are not changed. Service departments remain the service-picker
  concept. HR departments are a separate staffing org unit.

## Locked decisions

| Decision | Choice |
| --- | --- |
| HR detail | Staff count per shift line; FTE calculated |
| Department source | New curated HR departments per vertical |
| Hotel org chart | Standard hotel departments and roles |
| Starter data | Illustrative starter headcounts seeded |
| Departments in the planner | Derived from placed rooms + manual inclusion |
| Headcount editing | Admin baseline + per-plan staff-count override |
| Full-time week | 48 hours |
| Shift input | Hours per shift + shifts per week |
| Planner override scope | Staff count per shift line only |

## FTE model

```
line weekly hours = staffCount × hoursPerShift × shiftsPerWeek
line FTE          = line weekly hours ÷ 48
role headcount    = sum of line staff counts
role FTE          = sum of line FTE
```

Worked example (Cardiology nurses):

| Line | Staff | Hours | Shifts/week | Weekly hours |
| --- | --- | --- | --- | --- |
| Day, full-time | 4 | 8 | 6 | 192 |
| Evening, part-time | 2 | 8 | 3 | 48 |
| Weekend, part-time | 1 | 12 | 2 | 24 |
| Total | 7 | | | 264 |

`264 ÷ 48 = 5.5 FTE`. The planner shows the breakdown, not only the total.

Limits: contractual hours only. No annual leave, sickness, training or relief
staff. Preliminary workforce planning, not rostering or payroll.

## Data model

### `StaffingDepartment`

Curated org unit per vertical.

- `id` (stable kebab-case; hotel IDs prefixed `hotel-`)
- `vertical` (`healthcare` | `hospitality`)
- `name`
- `departmentType` (clinical, diagnostic, support, administrative,
  rooms-division, food-beverage, operations, wellness, property)
- `description?`
- `sortOrder`

### `StaffRole`

One position per vertical.

- `id`
- `vertical`
- `staffType` (`medical` | `non-medical`)
- `discipline` (physician, nurse, dentist, pharmacist, therapist,
  medical-technician, administration, support, front-office, housekeeping,
  food-beverage, kitchen, engineering, security, spa-recreation,
  sales-marketing, finance, human-resources, information-technology,
  purchasing)
- `name`
- `grade?`
- `description?`
- `departmentIds[]` (departments the role can be assigned to)
- `sortOrder`

### `StaffingLine`

One shift line per department/role. Multiple lines per role are allowed.

- `id` (`cuid` for admin-created rows, deterministic IDs for seeded rows)
- `vertical`
- `departmentId`
- `roleId`
- `shiftLabel` (Day, Evening, Night, Weekend or custom)
- `employmentType` (`full-time` | `part-time`, display label)
- `staffCount`
- `hoursPerShift`
- `shiftsPerWeek`
- `notes?`
- `sortOrder`

### Room template

- `defaultStaffingDepartmentId?` (plain string, like
  `defaultServiceDepartmentCode`; validated in seed and admin).

### Building plan state

```ts
staffing: {
  includedDepartmentIds: string[];
  lineStaffCounts: Record<string, number>; // line id -> override
}
```

- `PlacedRoom.staffingDepartmentId?` overrides the room template default.
- Storage version 11; plans v1–v10 migrate with empty staffing.

## Catalog content

### Hospital departments

Emergency, Intensive care, Inpatient wards, Outpatient clinics, Operating
rooms, Cardiac cath lab, Endoscopy, Dialysis, Cardiology, Oncology, Pediatrics,
Obstetrics & gynecology, Dental, Aesthetic clinic, Physiotherapy &
rehabilitation, Ophthalmology, Pharmacy, Laboratory, Radiology & imaging,
Sterile processing (CSSD), Hospital administration, Human resources, Finance &
revenue cycle, Health information, Information technology, Quality &
compliance, Marketing & communications, Patient services, Facilities &
engineering, Biomedical engineering, Housekeeping, Laundry, Security,
Procurement & stores, Catering.

### Hospital roles

- Physicians: Department Head, Consultant, Specialist, GP, Medical Officer.
- Nurses: Nursing Manager, Head Nurse, Nurse, Midwife (OB/GYN only).
- Dentists: Consultant Dentist, Dentist Specialist, Junior Dentist (Dental and
  Aesthetic clinic only).
- Pharmacists: Clinical Pharmacist, Community Pharmacist, Junior Pharmacist.
- Therapists: Specialist Therapist, Junior Therapist.
- Medical technicians: Laboratory, Radiology/Imaging, Ultrasound, Dialysis,
  Anesthesia, Operating Room, Cath Lab, Endoscopy, ECG, Respiratory, Pharmacy,
  Sterile Processing (CSSD), Dental, Ophthalmic, Patient Care, Phlebotomy,
  Physiotherapy, Biomedical Equipment.
- Non-medical administration/support: Hospital Administrator, Department
  Manager, HR Manager, HR Officer, Finance Manager, Accountant, Billing &
  Coding, Insurance/Claims, Receptionist/Front Desk, Patient Access, Medical
  Records/HIM, IT Manager, IT Support, Facilities Manager, Maintenance
  Technician, Housekeeping Supervisor, Housekeeping Attendant, Laundry
  Supervisor, Laundry Attendant, Security Manager, Security Officer,
  Procurement Officer, Storekeeper, Quality & Compliance Officer, Marketing &
  Communications Officer, Catering Supervisor, Food Service Attendant, Ward
  Clerk, Call Center Agent, Patient Relations Officer, Driver/Porter, Legal
  Counsel.

### Hotel departments

General administration, Front office, Housekeeping, Laundry, Food & beverage,
Kitchen, Engineering & maintenance, Security, Spa & recreation, Sales &
marketing, Finance, Human resources, Information technology, Purchasing &
stores.

### Hotel roles

General Manager, Department Manager, Front Office Manager, Assistant Front
Office Manager, Receptionist, Night Auditor, Concierge, Bell Attendant,
Reservations Agent, Guest Relations Officer, Telephone Operator, Executive
Housekeeper, Housekeeping Supervisor, Room Attendant, Public Area Attendant,
Houseman, Linen Room Attendant, Laundry Manager, Laundry Attendant, Tailor,
F&B Manager, Restaurant Manager, F&B Supervisor, Waiter/Waitress, Bartender,
Host/Hostess, Banquet Server, Room Service Attendant, Cashier, Executive Chef,
Sous Chef, Chef de Partie, Commis Chef, Pastry Chef, Steward/Kitchen Assistant,
Chief Engineer, Maintenance Technician, Painter, Gardener, Security Manager,
Security Officer, CCTV Operator, Lifeguard, Spa Manager, Spa Therapist,
Fitness Instructor, Pool Attendant, Director of Sales, Sales Manager, Marketing
Coordinator, Revenue Manager, Financial Controller, Accountant, Purchasing
Officer, Storekeeper, HR Manager, HR Officer, Training Manager, IT Manager, IT
Support Technician.

### Room-to-department mapping

- Every hospital and hotel room template maps to exactly one HR department.
- Hospital map highlights: CCU/cardiac diagnostics → Cardiology, NICU/PICU →
  Pediatrics, LDR/postpartum/antepartum → OB/GYN, dental operatory → Dental,
  ophthalmology exam → Ophthalmology, OR/anaesthesia/pre-op/PACU → Operating
  rooms, cath lab → Cardiac cath lab, endoscopy → Endoscopy, dialysis →
  Dialysis, chemotherapy/apheresis → Oncology, rehab rooms → Physiotherapy,
  labs → Laboratory, imaging → Radiology, CSSD → CSSD, plant rooms →
  Facilities, records → Health information, IT server → IT, security office →
  Security.
- Hotel map highlights: guest rooms and suites → Housekeeping, lobby/front
  desk → Front office, restaurants/bars/banquets → F&B, kitchens → Kitchen,
  laundry → Laundry, spa/pool/fitness → Spa & recreation, security/fire →
  Security, plant rooms → Engineering, receiving/loading → Purchasing,
  admin offices → General administration, training/lockers → HR.

## Planner behaviour

1. Place a room. The effective staffing department is
   `room.staffingDepartmentId ?? roomTemplate.defaultStaffingDepartmentId`.
2. Open the **Staffing & HR** step (step 4, between Rooms & beds and Fit-out).
   It collects the unique departments from placed rooms and exposes them as a
   department list with a detail pane.
3. Manual inclusions add departments with no rooms (HR, Finance, IT, etc.).
4. Each department shows its included rooms, included staff grouped by role,
   and baseline shift lines with headcount, weekly hours and FTE.
5. A plan user can change the staff count per line. Hours, shifts and the shift
   pattern stay as the admin defined them.
6. FTE and totals recalculate immediately.
7. Reset a line, a department, or all overrides to the admin baseline.
8. Rooms without a staffing department are reported in the step with a
   department picker; reassigning a room moves it to that department.
9. Totals: headcount, FTE, weekly hours, medical vs non-medical, department
   count, role count, room count and unassigned rooms.
10. Review and the summary drawer show a read-only overview (departments,
    included rooms, included staff) with an **Edit staffing** link; editing
    happens only in the Staffing & HR step.
11. The admin saved-plan page and the saved PDF use the same
    `summarizeStaffing()` result: per-department included rooms, included staff
    and per-line overrides.

## Admin behaviour

New "Staffing" group with three entities:

1. **Staffing departments** — create/read/update/delete departments.
2. **HR roles** — create/read/update/delete roles and their applicable
   departments.
3. **Department staffing** — create/read/update/delete shift lines
   (department + role + shift + staff count + hours + shifts/week + notes).

Rooms admin screen gains a "Default staffing department" field.

Validation:

- Department and role must share a vertical.
- Role must be applicable to the department.
- Hours per shift 0.5–24; shifts per week 0–7; staff count 0–10,000.
- Deleting a department or role cascades its lines; deleting a department also
  removes it from role applicability lists, clears room defaults, and those
  rooms show as unassigned.
- Re-seeding inserts authored departments/roles only when missing and inserts
  starter lines only when that vertical has no lines, so admin edits survive
  re-seeding.

## Implementation phases

### Phase 1 — Schema and catalog

- [x] Add `StaffingDepartment`, `StaffRole`, `StaffingLine` models and
  `RoomTemplate.defaultStaffingDepartmentId` in `prisma/schema.prisma`.
- [x] Create and apply the migration.
- [x] Add staffing domain types and labels.
- [x] Add hospital and hotel department/role/line data.
- [x] Add the complete room-to-department map.
- [x] Add staffing catalog validation.

### Phase 2 — Seed and data layer

- [x] Seed staffing departments, roles and starter lines.
- [x] Validate room mappings and role applicability in the seed.
- [x] Load staffing data in `getPlannerCatalog`.
- [x] Map rows to serializable domain objects.
- [x] Add staffing counts to seed output.

### Phase 3 — Planner state

- [x] Add `BuildingPlan.staffing` and `PlacedRoom.staffingDepartmentId`.
- [x] Add reducer actions for room department, manual inclusion, line override
  and reset.
- [x] Migrate stored plans to version 11.
- [x] Update example building loading.

### Phase 4 — Planner UI

- [x] Add the staffing summary calculation.
- [x] Add the Staffing & HR step with derived departments, included rooms,
  included staff and line breakdowns.
- [x] Reduce the Review tab and summary drawer to a read-only overview with an
  Edit staffing action.
- [x] Add manual department inclusion and reset controls.
- [x] Report and resolve unassigned rooms.
- [x] Show included rooms and included staff on the admin plan page and in the
  saved PDF.

### Phase 5 — Admin dashboard

- [x] Add the Staffing nav group and entity keys.
- [x] Add staffing department CRUD.
- [x] Add HR role CRUD.
- [x] Add department staffing-line CRUD.
- [x] Add the room default staffing department field.
- [x] Add dashboard counts.

### Phase 6 — Documentation and verification

- [x] Update `AGENTS.md` and `README.md`.
- [x] Run `npm run db:migrate`, `npm run db:seed`, `npm run lint`,
  `npx tsc --noEmit`, `npm run build`.
- [x] Verify hospital and hotel HR tabs, admin CRUD, persistence and reset.

## Implementation notes

- Migration `20261214093619_add_staffing_catalog` creates
  `StaffingDepartment`, `StaffRole` and `StaffingLine` and adds
  `RoomTemplate.defaultStaffingDepartmentId`.
- Seed baseline: 49 departments (35 hospital / 14 hotel), 128 roles and 261
  illustrative lines. Every room template maps to one department.
- Authored departments and roles are inserted only when missing; starter lines
  are inserted only when a vertical has no lines. Admin edits survive re-seeding.
- Staff count is capped at 10,000 per line; hours per shift 0.5–24; shifts per
  week 0–7.
- Deleting a department cascades its lines, removes the id from role
  applicability lists and clears room defaults.
- Stored plans use version 11; versions 1–10 migrate with empty staffing state.
- There is no automated test suite. Verification used `db:seed`, lint,
  type-check, the production build, both planner pages, the three admin lists and
  new-form pages, and direct CRUD/cleanup checks.

## Out of scope

- Payroll, salaries, recruitment and rostering.
- Leave, sickness, training and relief-factor modelling.
- Automatic staffing scaling by bed count or room count.
- Linking HR departments to service departments (services stay independent).
