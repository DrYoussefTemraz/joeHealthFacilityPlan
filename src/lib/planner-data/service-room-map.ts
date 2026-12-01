import type { RoomCategory } from "../types";

/**
 * Service-to-room relevance.
 *
 * The workbook describes where a service is delivered through `planning_unit`
 * and `department`, not through the planner's physical room template IDs.
 * This file bridges the two. Manual service-code overrides always win, then
 * exact planning-unit templates, then keyword refinement for generic imaging
 * and laboratory rooms, then room-category fallback.
 */

export const NON_ROOM_SERVICE_SETTINGS = new Set([
  "Home",
  "Remote",
  "Facility-wide",
]);

/** Planning units that describe a generic room family and benefit from name rules. */
const GENERIC_IMAGING_LAB_UNITS = new Set([
  "Imaging Room",
  "Imaging Bay",
  "Diagnostic Room",
  "Laboratory Bench",
  "Cardiac Diagnostic Room",
  "Neurodiagnostic Room",
  "Eye Diagnostic Room",
  "Pulmonary Function Lab",
  "PFT Booth",
  "Sleep Study Room",
  "CT Scanner Room",
  "CT Simulator Room",
  "ECG Bay",
  "Linear Accelerator Room",
  "Radiation Bunker",
  "Radiation Planning Room",
]);

export const PLANNING_UNIT_ROOM_CATEGORIES: Record<string, RoomCategory[]> = {
  "Consultation Room": ["ambulatory"],
  "Procedure Room": ["surgical-procedural", "ambulatory"],
  "Dental Chair": ["ambulatory"],
  "Operating Theatre": ["surgical-procedural"],
  "Support Area": ["support-logistics", "plant-engineering"],
  "Laboratory Bench": ["laboratory-pathology"],
  "Education Room": ["administrative-staff"],
  "Therapy Room": ["rehabilitation", "ambulatory"],
  "Teleconsultation Room": ["ambulatory"],
  "Office": ["administrative-staff"],
  "Diagnostic Room": ["diagnostic-imaging", "ambulatory"],
  "Pharmacy Bench": ["pharmacy"],
  "Physiotherapy Bay": ["rehabilitation"],
  "Neurodiagnostic Room": ["diagnostic-imaging"],
  "Imaging Room": ["diagnostic-imaging"],
  "Emergency Bay": ["emergency-trauma"],
  "Plaster Room": ["surgical-procedural", "ambulatory"],
  "Patient Home": [],
  "Audiometry Booth": ["ambulatory"],
  "Cardiac Diagnostic Room": ["diagnostic-imaging"],
  "Eye Diagnostic Room": ["diagnostic-imaging", "ambulatory"],
  "Treatment Bay": ["surgical-procedural", "ambulatory"],
  "Reception Desk": ["support-logistics", "administrative-staff"],
  "Endoscopy Room": ["surgical-procedural"],
  "Home Care Visit": [],
  "IVF Procedure Room": ["surgical-procedural", "ambulatory"],
  "Treatment Room": ["surgical-procedural", "ambulatory"],
  "Call Center Workstation": ["administrative-staff"],
  "Admission Desk": ["support-logistics", "administrative-staff"],
  "Assessment Room": ["ambulatory"],
  "Infusion Chair": ["renal-infusion"],
  "Resuscitation Bay": ["emergency-trauma"],
  "Allergy Testing Bay": ["ambulatory"],
  "Dialysis Station": ["renal-infusion"],
  "Physiotherapy Gym": ["rehabilitation"],
  "Vaccination Bay": ["ambulatory"],
  "Ambulance Bay": ["emergency-trauma"],
  "Bronchoscopy Room": ["surgical-procedural"],
  "Laser Room": ["ambulatory", "surgical-procedural"],
  "Mortuary Reception": ["support-logistics", "laboratory-pathology"],
  "Pharmacy Counter": ["pharmacy"],
  "Linear Accelerator Room": ["diagnostic-imaging"],
  "Pulmonary Function Lab": ["diagnostic-imaging"],
  "Chemotherapy Chair": ["renal-infusion"],
  "Cystoscopy Room": ["surgical-procedural"],
  "Equipment Store": ["support-logistics"],
  "Imaging Bay": ["diagnostic-imaging"],
  "PFT Booth": ["diagnostic-imaging"],
  "Radiation Planning Room": ["diagnostic-imaging", "administrative-staff"],
  "Telemedicine Studio": ["ambulatory"],
  "Ward Bedside": ["inpatient", "critical-care", "maternal-pediatric"],
  "CT Scanner Room": ["diagnostic-imaging"],
  "CT Simulator Room": ["diagnostic-imaging"],
  "ECG Bay": ["diagnostic-imaging"],
  "ENT Treatment Room": ["ambulatory", "surgical-procedural"],
  "Hysteroscopy Room": ["surgical-procedural"],
  "Radiation Bunker": ["diagnostic-imaging"],
  "Sleep Study Room": ["diagnostic-imaging"],
  "Treatment Cubicle": ["surgical-procedural", "ambulatory"],
  "Vehicle": ["emergency-trauma"],
};

export const PLANNING_UNIT_ROOM_TEMPLATE_IDS: Record<string, string[]> = {
  "Consultation Room": ["exam-room", "consultation-room"],
  "Procedure Room": [
    "minor-procedure-room",
    "minor-surgery-room",
    "wound-care-room",
    "cast-room",
  ],
  "Dental Chair": ["dental-operatory"],
  "Operating Theatre": ["operating-room", "hybrid-or"],
  "Support Area": [],
  "Laboratory Bench": [
    "clinical-chemistry-lab",
    "hematology-lab",
    "microbiology-lab",
    "blood-bank",
    "histology-lab",
    "cytology-lab",
    "phlebotomy-room",
    "point-of-care-testing",
  ],
  "Education Room": ["education-room"],
  "Therapy Room": [
    "ot-room",
    "speech-therapy-room",
    "pt-gym",
    "consultation-room",
  ],
  "Teleconsultation Room": ["telehealth-room"],
  "Office": ["private-office", "open-office"],
  "Diagnostic Room": [
    "ultrasound-room",
    "echo-stress-lab",
    "bone-density-room",
    "ophthalmology-exam-room",
  ],
  "Pharmacy Bench": [
    "main-pharmacy",
    "iv-cleanroom",
    "chemo-compounding",
    "satellite-pharmacy",
  ],
  "Physiotherapy Bay": [
    "pt-gym",
    "hydrotherapy-pool",
    "gait-lab",
    "ot-room",
  ],
  "Neurodiagnostic Room": ["neurodiagnostics-room"],
  "Imaging Room": [
    "mri-suite",
    "ct-suite",
    "xray-room",
    "ultrasound-room",
    "mammography-room",
    "nuclear-medicine-room",
    "pet-ct-suite",
    "fluoroscopy-room",
  ],
  "Emergency Bay": [
    "ed-exam-bay",
    "trauma-resus-bay",
    "fast-track-bay",
  ],
  "Plaster Room": ["cast-room"],
  "Patient Home": [],
  "Audiometry Booth": ["audiology-booth"],
  "Cardiac Diagnostic Room": ["echo-stress-lab"],
  "Eye Diagnostic Room": ["ophthalmology-exam-room"],
  "Treatment Bay": ["minor-procedure-room", "wound-care-room"],
  "Reception Desk": ["main-reception"],
  "Endoscopy Room": ["endoscopy-suite"],
  "Home Care Visit": [],
  "IVF Procedure Room": ["minor-surgery-room"],
  "Treatment Room": ["minor-procedure-room", "minor-surgery-room"],
  "Call Center Workstation": ["open-office"],
  "Admission Desk": ["main-reception"],
  "Assessment Room": ["consultation-room", "exam-room"],
  "Infusion Chair": ["infusion-chemo-bay"],
  "Resuscitation Bay": ["trauma-resus-bay"],
  "Allergy Testing Bay": ["exam-room"],
  "Dialysis Station": ["dialysis-bay"],
  "Physiotherapy Gym": ["pt-gym"],
  "Vaccination Bay": ["immunization-room"],
  "Ambulance Bay": ["ambulance-bay"],
  "Bronchoscopy Room": ["endoscopy-suite"],
  "Laser Room": ["minor-procedure-room"],
  "Mortuary Reception": ["autopsy-suite"],
  "Pharmacy Counter": ["main-pharmacy", "satellite-pharmacy"],
  "Linear Accelerator Room": ["radiation-therapy-vault"],
  "Pulmonary Function Lab": ["pulmonary-function-lab"],
  "Chemotherapy Chair": ["infusion-chemo-bay"],
  "Cystoscopy Room": ["minor-surgery-room"],
  "Equipment Store": ["equipment-storage"],
  "Imaging Bay": ["xray-room", "ultrasound-room"],
  "PFT Booth": ["pulmonary-function-lab"],
  "Radiation Planning Room": ["radiation-therapy-vault", "open-office"],
  "Telemedicine Studio": ["telehealth-room"],
  "Ward Bedside": [
    "med-surg-patient-room",
    "icu-bay",
    "nicu-bay",
    "picu-room",
  ],
  "CT Scanner Room": ["ct-suite"],
  "CT Simulator Room": ["ct-suite", "radiation-therapy-vault"],
  "ECG Bay": ["echo-stress-lab"],
  "ENT Treatment Room": ["exam-room", "consultation-room"],
  "Hysteroscopy Room": ["minor-surgery-room"],
  "Radiation Bunker": ["radiation-therapy-vault"],
  "Sleep Study Room": ["sleep-lab"],
  "Treatment Cubicle": ["minor-procedure-room"],
  "Vehicle": ["ambulance-bay"],
};

/**
 * Some departments deliver services inside a room family regardless of the
 * generic workbook planning unit. Critical care is the clearest example:
 * ventilation and bedside procedures are recorded as Therapy/Procedure Room
 * services, but they are delivered in ICU, HDU, burn and step-down rooms.
 */
export const SERVICE_DEPARTMENT_ROOM_TEMPLATE_IDS: Record<string, string[]> = {
  ICU: [
    "icu-bay",
    "ccu-bay",
    "trauma-icu-bay",
    "burn-unit-room",
    "high-dependency-unit",
    "isolation-icu-room",
    "step-down-room",
  ],
  NICU: ["nicu-bay"],
  PICU: ["picu-room"],
  // Wound care is part of burn-unit care even when the workbook records it as
  // an outpatient treatment-bay service.
  "OPD-WND": ["burn-unit-room"],
};

export const SERVICE_DEPARTMENT_ROOM_CATEGORIES: Record<
  string,
  RoomCategory[]
> = {
  ICU: ["critical-care"],
  NICU: ["critical-care"],
  PICU: ["critical-care"],
};

/** Preferred service department when a room template is added. */
export const ROOM_TEMPLATE_DEFAULT_SERVICE_DEPARTMENT: Record<string, string> = {
  "operating-room": "OR",
  "hybrid-or": "OR",
  "cardiac-cath-lab": "CATH",
  "interventional-radiology": "IMG",
  "endoscopy-suite": "END",
  "minor-procedure-room": "MINOR",
  "cast-room": "MINOR",
  "pacu-bay": "RECOV",
  "phase-2-recovery": "RECOV",
  "exam-room": "",
  "consultation-room": "",
  "telehealth-room": "TELE",
  "immunization-room": "VACC",
  "audiology-booth": "OPD-AUD",
  "ophthalmology-exam-room": "OPD-OPH",
  "dental-operatory": "OPD-DEN",
  "wound-care-room": "OPD-WND",
  "minor-surgery-room": "MINOR",
  "mri-suite": "IMG",
  "ct-suite": "IMG",
  "xray-room": "IMG",
  "ultrasound-room": "IMG",
  "mammography-room": "IMG",
  "nuclear-medicine-room": "IMG",
  "pet-ct-suite": "IMG",
  "fluoroscopy-room": "IMG",
  "echo-stress-lab": "CARDX",
  "bone-density-room": "IMG",
  "radiation-therapy-vault": "RADONC",
  "neurodiagnostics-room": "NEURODX",
  "pulmonary-function-lab": "PFT",
  "sleep-lab": "OPD-SLP",
  "clinical-chemistry-lab": "LAB",
  "hematology-lab": "LAB",
  "microbiology-lab": "LAB",
  "blood-bank": "LAB",
  "histology-lab": "LAB",
  "cytology-lab": "LAB",
  "phlebotomy-room": "LAB",
  "point-of-care-testing": "LAB",
  "autopsy-suite": "SUP-MOR",
  "main-pharmacy": "PHA",
  "iv-cleanroom": "PHA",
  "chemo-compounding": "PHA",
  "satellite-pharmacy": "PHA",
  "medication-room": "PHA",
  "drug-storage": "PHA",
  "cssd-decontamination": "SUP-CSSD",
  "cssd-assembly": "SUP-CSSD",
  "sterilizer-room": "SUP-CSSD",
  "sterile-storage": "SUP-CSSD",
  "scope-reprocessing": "SUP-CSSD",
  "dialysis-bay": "DIA",
  "home-dialysis-training": "DIA",
  "infusion-chemo-bay": "INFUS",
  "apheresis-room": "LAB",
  "pt-gym": "PHY",
  "ot-room": "OT",
  "speech-therapy-room": "OPD-SPH",
  "hydrotherapy-pool": "PHY",
  "gait-lab": "PHY",
  "nurses-station": "OR",
  "main-reception": "PAD-REG",
  "clean-utility": "SUP-HK",
  "soiled-utility": "SUP-HK",
  "equipment-storage": "SUP-PRO",
  "biomedical-workshop": "SUP-BME",
  "linen-room": "SUP-LAU",
  "dietary-kitchen": "SUP-CAT",
  "laundry-room": "SUP-LAU",
  "waste-holding": "SUP-WST",
  "materials-management": "SUP-PRO",
  "central-monitoring": "OR",
  "patient-transport": "SUP-TRN",
  "medical-records": "PAD-MR",
  "it-server-room": "SUP-IT",
  "security-office": "SUP-SEC",
  "education-room": "SUP-EDU",
  "icu-bay": "ICU",
  // The workbook has no CCU-specific service rows, so CCU uses the ICU profile.
  "ccu-bay": "ICU",
  "nicu-bay": "NICU",
  "picu-room": "PICU",
  "trauma-icu-bay": "ICU",
  // Burn care spans ICU, wound care and general surgery, so show all compatible
  // services by default instead of hiding them behind one department.
  "burn-unit-room": "",
  "high-dependency-unit": "ICU",
  "isolation-icu-room": "ICU",
  "ldr-room": "OPD-OBG",
  "postpartum-room": "OPD-OBG",
  "antepartum-room": "OPD-OBG",
  "pediatric-patient-room": "OPD-PED",
  "med-surg-patient-room": "",
  "med-surg-double-room": "",
  "isolation-negative-pressure": "",
  "protective-isolation-room": "",
  "bariatric-patient-room": "",
  "behavioral-health-room": "OPD-PSY",
  "palliative-care-room": "OPD-PAL",
  "step-down-room": "ICU",
  "long-term-care-room": "",
};

const IMAGING_LAB_NAME_RULES: Array<{
  test: RegExp;
  templateIds: string[];
}> = [
  { test: /\bPET\b/i, templateIds: ["pet-ct-suite"] },
  { test: /\bMRI\b|magnetic resonance/i, templateIds: ["mri-suite"] },
  { test: /\bCT\b|computed tomography/i, templateIds: ["ct-suite"] },
  { test: /x-?ray|radiograph/i, templateIds: ["xray-room"] },
  { test: /mammogra/i, templateIds: ["mammography-room"] },
  { test: /ultrasound|sonograph|doppler/i, templateIds: ["ultrasound-room"] },
  { test: /nuclear medicine|scintigra/i, templateIds: ["nuclear-medicine-room"] },
  { test: /fluoro/i, templateIds: ["fluoroscopy-room"] },
  { test: /echocardiogra|\becho\b|stress test/i, templateIds: ["echo-stress-lab"] },
  { test: /bone density|\bDEXA\b|densitometry/i, templateIds: ["bone-density-room"] },
  {
    test: /radiation therapy|radiotherapy|linear accelerator/i,
    templateIds: ["radiation-therapy-vault"],
  },
  { test: /clinical chemistry|chemistry/i, templateIds: ["clinical-chemistry-lab"] },
  { test: /hematology|haematology/i, templateIds: ["hematology-lab"] },
  { test: /microbiolog|culture/i, templateIds: ["microbiology-lab"] },
  {
    test: /blood bank|crossmatch|cross-match|transfusion/i,
    templateIds: ["blood-bank"],
  },
  { test: /histolog|histopath/i, templateIds: ["histology-lab"] },
  { test: /cytolog/i, templateIds: ["cytology-lab"] },
  { test: /phlebotomy|blood collection/i, templateIds: ["phlebotomy-room"] },
  { test: /point of care|\bPOCT\b/i, templateIds: ["point-of-care-testing"] },
];

/** Service-code overrides for exceptions that cannot be inferred. */
export const MANUAL_SERVICE_ROOM_OVERRIDES: Record<string, string[]> = {
  // Burn assessment is recorded against the emergency bay, but it is also a
  // core burn-unit activity.
  EMR0066: [
    "ed-exam-bay",
    "trauma-resus-bay",
    "fast-track-bay",
    "burn-unit-room",
  ],
  // Burn dressings are recorded as general-surgery procedure-room services.
  GS0002: [
    "minor-procedure-room",
    "minor-surgery-room",
    "wound-care-room",
    "cast-room",
    "burn-unit-room",
  ],
  GS0003: [
    "minor-procedure-room",
    "minor-surgery-room",
    "wound-care-room",
    "cast-room",
    "burn-unit-room",
  ],
  GS0004: [
    "minor-procedure-room",
    "minor-surgery-room",
    "wound-care-room",
    "cast-room",
    "burn-unit-room",
  ],
};

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

function matchImagingLabRule(name: string): string[] {
  for (const rule of IMAGING_LAB_NAME_RULES) {
    if (rule.test.test(name)) {
      return rule.templateIds;
    }
  }
  return [];
}

export function getServiceRoomMapping(input: {
  code: string;
  name: string;
  planningUnit?: string | null;
  serviceSetting?: string | null;
  departmentCode?: string | null;
}): {
  isRoomBased: boolean;
  roomCategories: RoomCategory[];
  roomTemplateIds: string[];
} {
  const planningUnit = input.planningUnit?.trim() ?? "";
  const setting = input.serviceSetting?.trim() ?? "";
  const departmentCode = input.departmentCode?.trim() ?? "";
  const departmentTemplates =
    SERVICE_DEPARTMENT_ROOM_TEMPLATE_IDS[departmentCode] ?? [];
  const departmentCategories =
    SERVICE_DEPARTMENT_ROOM_CATEGORIES[departmentCode] ?? [];
  const baseCategories = PLANNING_UNIT_ROOM_CATEGORIES[planningUnit] ?? [];

  if (NON_ROOM_SERVICE_SETTINGS.has(setting)) {
    return { isRoomBased: false, roomCategories: [], roomTemplateIds: [] };
  }

  const manual = MANUAL_SERVICE_ROOM_OVERRIDES[input.code];
  if (manual?.length) {
    return {
      isRoomBased: true,
      roomCategories: unique([...baseCategories, ...departmentCategories]),
      roomTemplateIds: unique([...manual, ...departmentTemplates]),
    };
  }

  const baseTemplates = PLANNING_UNIT_ROOM_TEMPLATE_IDS[planningUnit] ?? [];
  const keywordTemplates = GENERIC_IMAGING_LAB_UNITS.has(planningUnit)
    ? matchImagingLabRule(input.name)
    : [];

  const roomTemplateIds = unique([
    ...(keywordTemplates.length > 0 ? keywordTemplates : baseTemplates),
    ...departmentTemplates,
  ]);

  return {
    isRoomBased: true,
    roomCategories: unique([...baseCategories, ...departmentCategories]),
    roomTemplateIds,
  };
}
