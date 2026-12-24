import type {
  BedClass,
  BedClassGroup,
  PlannerCatalog,
  PlannerVertical,
} from "@/lib/types";
import { BED_CLASS_GROUPS } from "@/lib/planner/beds";

/**
 * Bed classes are reference data, not room categories. A room can be an ICU
 * bay or a procedure room while its beds still need a separate clinical class.
 * The inclusion flag decides whether a class contributes to the headline bed
 * figure; excluded classes stay visible in the classification summary.
 */

export const healthcareBedClasses: BedClass[] = [
  {
    id: "internal-medicine",
    vertical: "healthcare",
    name: "Internal medicine bed",
    shortName: "Internal medicine",
    group: "inpatient",
    includeInBedCount: true,
    unitLabel: "bed",
    description:
      "General inpatient, isolation, bariatric, behavioural, palliative and long-term care beds.",
    sortOrder: 10,
  },
  {
    id: "step-down",
    vertical: "healthcare",
    name: "Step-down / HDU bed",
    shortName: "Step-down / HDU",
    group: "critical-care",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Step-down and high-dependency beds between ward and ICU care.",
    sortOrder: 20,
  },
  {
    id: "icu",
    vertical: "healthcare",
    name: "ICU bed",
    shortName: "ICU",
    group: "critical-care",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Adult intensive-care beds, including isolation ICU beds.",
    sortOrder: 30,
  },
  {
    id: "ccu",
    vertical: "healthcare",
    name: "CCU bed",
    shortName: "CCU",
    group: "critical-care",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Cardiac critical-care beds.",
    sortOrder: 40,
  },
  {
    id: "picu",
    vertical: "healthcare",
    name: "PICU bed",
    shortName: "PICU",
    group: "critical-care",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Paediatric intensive-care beds.",
    sortOrder: 50,
  },
  {
    id: "trauma-icu",
    vertical: "healthcare",
    name: "Trauma ICU bed",
    shortName: "Trauma ICU",
    group: "critical-care",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Trauma and high-acuity critical-care beds.",
    sortOrder: 60,
  },
  {
    id: "burn",
    vertical: "healthcare",
    name: "Burn unit bed",
    shortName: "Burn",
    group: "critical-care",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Critical-care beds in the burn unit.",
    sortOrder: 70,
  },
  {
    id: "maternity",
    vertical: "healthcare",
    name: "Maternity bed",
    shortName: "Maternity",
    group: "maternal",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Labour, delivery, recovery, postpartum and antepartum beds.",
    sortOrder: 80,
  },
  {
    id: "pediatric",
    vertical: "healthcare",
    name: "Pediatric bed",
    shortName: "Pediatric",
    group: "pediatric",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "General paediatric inpatient beds.",
    sortOrder: 90,
  },
  {
    id: "nursery-bassinet",
    vertical: "healthcare",
    name: "Nursery bassinet",
    shortName: "Nursery",
    group: "nursery",
    includeInBedCount: false,
    unitLabel: "bassinet",
    description:
      "Well-baby nursery bassinets. Tracked separately from the headline bed figure.",
    sortOrder: 100,
  },
  {
    id: "incubator-conventional",
    vertical: "healthcare",
    name: "Conventional incubator",
    shortName: "Conventional",
    group: "incubator",
    includeInBedCount: true,
    unitLabel: "incubator",
    description: "Closed, temperature- and humidity-controlled neonatal incubator.",
    sortOrder: 110,
  },
  {
    id: "incubator-open-warmer",
    vertical: "healthcare",
    name: "Open radiant warmer",
    shortName: "Open radiant",
    group: "incubator",
    includeInBedCount: true,
    unitLabel: "warmer",
    description: "Open neonatal bed with a radiant warmer.",
    sortOrder: 120,
  },
  {
    id: "incubator-hybrid",
    vertical: "healthcare",
    name: "Hybrid incubator-warmer",
    shortName: "Hybrid",
    group: "incubator",
    includeInBedCount: true,
    unitLabel: "incubator",
    description: "Combined closed incubator and open warmer.",
    sortOrder: 130,
  },
  {
    id: "incubator-transport",
    vertical: "healthcare",
    name: "Transport incubator",
    shortName: "Transport",
    group: "incubator",
    includeInBedCount: true,
    unitLabel: "incubator",
    description: "Incubator used for neonatal transfer.",
    sortOrder: 140,
  },
  {
    id: "incubator-isolation",
    vertical: "healthcare",
    name: "Isolation incubator",
    shortName: "Isolation",
    group: "incubator",
    includeInBedCount: true,
    unitLabel: "incubator",
    description: "Incubator in an isolation or negative-pressure setting.",
    sortOrder: 150,
  },
  {
    id: "emergency",
    vertical: "healthcare",
    name: "Emergency bed",
    shortName: "Emergency",
    group: "emergency",
    includeInBedCount: true,
    unitLabel: "bed",
    description:
      "Emergency department exam, resuscitation, fast-track, crisis and decontamination beds.",
    sortOrder: 160,
  },
  {
    id: "observation-reception",
    vertical: "healthcare",
    name: "Observation / reception bed",
    shortName: "Observation / reception",
    group: "observation",
    includeInBedCount: true,
    unitLabel: "bed",
    description:
      "Short-stay observation, admission and reception beds. Included in the headline figure.",
    sortOrder: 170,
  },
  {
    id: "surgical-recovery",
    vertical: "healthcare",
    name: "Surgical recovery bed",
    shortName: "Recovery",
    group: "recovery",
    includeInBedCount: false,
    unitLabel: "bed",
    description:
      "PACU, phase II and pre-op holding beds. Shown separately by default.",
    sortOrder: 180,
  },
  {
    id: "treatment-space",
    vertical: "healthcare",
    name: "Treatment space",
    shortName: "Treatment",
    group: "treatment",
    includeInBedCount: false,
    unitLabel: "space",
    description:
      "Dialysis, infusion, apheresis, sleep-study, exam and outpatient treatment spaces.",
    sortOrder: 190,
  },
  {
    id: "procedure-space",
    vertical: "healthcare",
    name: "Procedure space",
    shortName: "Procedure",
    group: "procedure",
    includeInBedCount: false,
    unitLabel: "space",
    description:
      "Operating, catheter, interventional, endoscopy and minor-procedure spaces.",
    sortOrder: 200,
  },
  {
    id: "staff-bed",
    vertical: "healthcare",
    name: "Staff bed",
    shortName: "Staff",
    group: "staff",
    includeInBedCount: false,
    unitLabel: "bed",
    description: "On-call and staff sleep beds. Shown separately from patient beds.",
    sortOrder: 210,
  },
];

export const hospitalityBedClasses: BedClass[] = [
  {
    id: "guest-bed",
    vertical: "hospitality",
    name: "Guest bed",
    shortName: "Guest",
    group: "guest",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "Sleeping places in guest rooms, suites and serviced apartments.",
    sortOrder: 10,
  },
  {
    id: "first-aid-bed",
    vertical: "hospitality",
    name: "First aid bed",
    shortName: "First aid",
    group: "treatment",
    includeInBedCount: false,
    unitLabel: "bed",
    description:
      "First aid and employee treatment beds. Shown separately from guest beds.",
    sortOrder: 20,
  },
];

/**
 * Template defaults for the hospital catalogue. Every room template with
 * patientBeds > 0 must have a mapping; the seed validates this.
 */
export const HEALTHCARE_ROOM_BED_CLASS: Record<string, string> = {
  "med-surg-patient-room": "internal-medicine",
  "med-surg-double-room": "internal-medicine",
  "isolation-negative-pressure": "internal-medicine",
  "protective-isolation-room": "internal-medicine",
  "bariatric-patient-room": "internal-medicine",
  "behavioral-health-room": "internal-medicine",
  "palliative-care-room": "internal-medicine",
  "step-down-room": "step-down",
  "long-term-care-room": "internal-medicine",

  "icu-bay": "icu",
  "icu-multi-bay": "icu",
  "ccu-bay": "ccu",
  "nicu-bay": "incubator-conventional",
  "picu-room": "picu",
  "trauma-icu-bay": "trauma-icu",
  "burn-unit-room": "burn",
  "high-dependency-unit": "step-down",
  "isolation-icu-room": "icu",

  "ldr-room": "maternity",
  "postpartum-room": "maternity",
  "antepartum-room": "maternity",
  "well-baby-nursery": "nursery-bassinet",
  "pediatric-patient-room": "pediatric",

  "operating-room": "procedure-space",
  "hybrid-or": "procedure-space",
  "cardiac-cath-lab": "procedure-space",
  "interventional-radiology": "procedure-space",
  "endoscopy-suite": "procedure-space",
  "minor-procedure-room": "procedure-space",
  "pre-op-holding": "surgical-recovery",
  "pacu-bay": "surgical-recovery",
  "phase-2-recovery": "surgical-recovery",
  "cast-room": "procedure-space",

  "ed-exam-bay": "emergency",
  "trauma-resus-bay": "emergency",
  "ed-triage": "observation-reception",
  "behavioral-crisis-room": "emergency",
  "ed-decontamination": "emergency",
  "fast-track-bay": "emergency",

  "sleep-lab": "treatment-space",

  "dialysis-bay": "treatment-space",
  "home-dialysis-training": "treatment-space",
  "infusion-chemo-bay": "treatment-space",
  "apheresis-room": "treatment-space",

  "exam-room": "treatment-space",
  "ophthalmology-exam-room": "treatment-space",
  "dental-operatory": "treatment-space",
  "wound-care-room": "treatment-space",
  "minor-surgery-room": "procedure-space",

  "main-reception": "observation-reception",
  "on-call-room": "staff-bed",
};

/**
 * Template defaults for the hotel catalogue. Only guest sleeping places count
 * as guest beds; the first aid bed is deliberately separate.
 */
export const HOSPITALITY_ROOM_BED_CLASS: Record<string, string> = {
  "hotel-standard-king-room": "guest-bed",
  "hotel-standard-double-queen-room": "guest-bed",
  "hotel-twin-room": "guest-bed",
  "hotel-accessible-king-room": "guest-bed",
  "hotel-family-room": "guest-bed",
  "hotel-connecting-king-room": "guest-bed",
  "hotel-club-room": "guest-bed",
  "hotel-extended-stay-studio": "guest-bed",
  "hotel-resort-king-room": "guest-bed",
  "hotel-junior-suite": "guest-bed",
  "hotel-executive-suite": "guest-bed",
  "hotel-presidential-suite": "guest-bed",
  "hotel-family-suite": "guest-bed",
  "hotel-serviced-apartment": "guest-bed",
  "hotel-first-aid-room": "first-aid-bed",
};

export const BED_CLASS_ROOM_MAP: Record<
  PlannerVertical,
  Record<string, string>
> = {
  healthcare: HEALTHCARE_ROOM_BED_CLASS,
  hospitality: HOSPITALITY_ROOM_BED_CLASS,
  universities: {},
};

export function isBedClassGroup(value: unknown): value is BedClassGroup {
  return (
    typeof value === "string" &&
    BED_CLASS_GROUPS.includes(value as BedClassGroup)
  );
}

export function getBedClassesForVertical(
  vertical: PlannerVertical,
): BedClass[] {
  if (vertical === "hospitality") {
    return hospitalityBedClasses;
  }
  if (vertical === "universities") {
    return [];
  }
  return healthcareBedClasses;
}

/**
 * Fail the seed if a class, a mapping or a bed-bearing room is inconsistent.
 * Keeping this check in the data layer means the planner never receives a room
 * whose beds have no class, and the admin never receives a cross-vertical id.
 */
export function assertValidBedClassCatalog(
  catalog: PlannerCatalog,
  roomMap: Record<string, string>,
): void {
  const classIds = new Set<string>();

  for (const bedClass of catalog.bedClasses) {
    if (!/^[a-z0-9-]+$/.test(bedClass.id)) {
      throw new Error(`Bed class id "${bedClass.id}" is not kebab-case`);
    }
    if (classIds.has(bedClass.id)) {
      throw new Error(`Duplicate bed class id "${bedClass.id}"`);
    }
    if (bedClass.vertical !== catalog.vertical) {
      throw new Error(
        `Bed class "${bedClass.id}" uses vertical "${bedClass.vertical}" but the catalog is "${catalog.vertical}"`,
      );
    }
    if (!isBedClassGroup(bedClass.group)) {
      throw new Error(
        `Bed class "${bedClass.id}" has unknown group "${bedClass.group}"`,
      );
    }
    if (!bedClass.name.trim() || !bedClass.shortName.trim()) {
      throw new Error(`Bed class "${bedClass.id}" needs a name and short name`);
    }
    if (bedClass.unitLabel !== undefined && !bedClass.unitLabel.trim()) {
      throw new Error(`Bed class "${bedClass.id}" has an empty unit label`);
    }

    classIds.add(bedClass.id);
  }

  const roomIds = new Set(catalog.roomTemplates.map((room) => room.id));

  for (const room of catalog.roomTemplates) {
    const classId = roomMap[room.id];

    if (room.patientBeds > 0 && !classId) {
      throw new Error(
        `Room "${room.id}" has ${room.patientBeds} beds but no default bed class`,
      );
    }

    if (classId && !classIds.has(classId)) {
      throw new Error(
        `Room "${room.id}" references unknown bed class "${classId}"`,
      );
    }
  }

  for (const roomId of Object.keys(roomMap)) {
    if (!roomIds.has(roomId)) {
      throw new Error(
        `Bed class map references unknown room template "${roomId}"`,
      );
    }
  }
}
