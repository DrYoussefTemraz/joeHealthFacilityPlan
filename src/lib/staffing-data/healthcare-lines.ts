import type { StaffEmploymentType } from "@/lib/types";

import type { StaffingLineSeed } from "./types";

type LineOptions = {
  key: string;
  staffCount: number;
  shiftLabel?: string;
  employmentType?: StaffEmploymentType;
  hoursPerShift?: number;
  shiftsPerWeek?: number;
  notes?: string;
};

function line(
  departmentId: string,
  roleId: string,
  options: LineOptions,
): StaffingLineSeed {
  const employmentType = options.employmentType ?? "full-time";

  return {
    id: `line-${departmentId}-${roleId.replace(/^role-/, "")}-${options.key}`,
    vertical: "healthcare",
    departmentId,
    roleId,
    shiftLabel: options.shiftLabel ?? "Day",
    employmentType,
    staffCount: options.staffCount,
    hoursPerShift: options.hoursPerShift ?? 8,
    shiftsPerWeek:
      options.shiftsPerWeek ?? (employmentType === "part-time" ? 3 : 6),
    notes: options.notes,
  };
}

function fullTime(
  departmentId: string,
  roleId: string,
  staffCount: number,
  key = "day",
): StaffingLineSeed {
  return line(departmentId, roleId, { key, staffCount });
}

function partTime(
  departmentId: string,
  roleId: string,
  staffCount: number,
  key: string,
  shiftLabel: string,
  hoursPerShift = 8,
  shiftsPerWeek = 3,
): StaffingLineSeed {
  return line(departmentId, roleId, {
    key,
    staffCount,
    shiftLabel,
    employmentType: "part-time",
    hoursPerShift,
    shiftsPerWeek,
  });
}

/**
 * Illustrative starter staffing. These are planning assumptions, not
 * benchmarks. Re-seeding only inserts them when the staffing table is empty.
 */
export const healthcareStaffingLines: StaffingLineSeed[] = [
  // Emergency
  fullTime("dept-emergency", "role-physician-head", 1),
  fullTime("dept-emergency", "role-physician-consultant", 2),
  fullTime("dept-emergency", "role-physician-specialist", 4),
  fullTime("dept-emergency", "role-physician-gp", 4),
  fullTime("dept-emergency", "role-physician-officer", 2),
  fullTime("dept-emergency", "role-nurse-staff", 12),
  partTime("dept-emergency", "role-nurse-staff", 6, "evening-pt", "Evening"),
  fullTime("dept-emergency", "role-technician-patient-care", 8),
  fullTime("dept-emergency", "role-technician-ecg", 2),
  fullTime("dept-emergency", "role-admin-receptionist", 2),
  fullTime("dept-emergency", "role-admin-security-officer", 2),
  fullTime("dept-emergency", "role-admin-ward-clerk", 2),

  // Intensive care
  fullTime("dept-icu", "role-physician-head", 1),
  fullTime("dept-icu", "role-physician-consultant", 2),
  fullTime("dept-icu", "role-physician-specialist", 4),
  fullTime("dept-icu", "role-nurse-staff", 14),
  partTime("dept-icu", "role-nurse-staff", 6, "night-pt", "Night", 12, 2),
  fullTime("dept-icu", "role-technician-respiratory", 4),
  fullTime("dept-icu", "role-technician-patient-care", 8),
  fullTime("dept-icu", "role-admin-ward-clerk", 2),

  // Inpatient wards
  fullTime("dept-inpatient-wards", "role-physician-head", 1),
  fullTime("dept-inpatient-wards", "role-physician-consultant", 2),
  fullTime("dept-inpatient-wards", "role-physician-specialist", 5),
  fullTime("dept-inpatient-wards", "role-nurse-staff", 16),
  partTime("dept-inpatient-wards", "role-nurse-staff", 8, "evening-pt", "Evening"),
  fullTime("dept-inpatient-wards", "role-technician-patient-care", 10),
  fullTime("dept-inpatient-wards", "role-admin-ward-clerk", 3),

  // Outpatient clinics
  fullTime("dept-outpatient-clinics", "role-physician-head", 1),
  fullTime("dept-outpatient-clinics", "role-physician-consultant", 4),
  fullTime("dept-outpatient-clinics", "role-physician-specialist", 6),
  fullTime("dept-outpatient-clinics", "role-physician-gp", 4),
  fullTime("dept-outpatient-clinics", "role-physician-officer", 2),
  fullTime("dept-outpatient-clinics", "role-nurse-staff", 10),
  fullTime("dept-outpatient-clinics", "role-admin-receptionist", 6),
  fullTime("dept-outpatient-clinics", "role-admin-ward-clerk", 2),
  fullTime("dept-outpatient-clinics", "role-technician-phlebotomy", 2),

  // Operating rooms
  fullTime("dept-operating-rooms", "role-physician-head", 1),
  fullTime("dept-operating-rooms", "role-physician-consultant", 4),
  fullTime("dept-operating-rooms", "role-physician-specialist", 6),
  fullTime("dept-operating-rooms", "role-nurse-staff", 12),
  fullTime("dept-operating-rooms", "role-technician-anesthesia", 6),
  fullTime("dept-operating-rooms", "role-technician-operating-room", 10),
  fullTime("dept-operating-rooms", "role-technician-cssd", 2),

  // Cardiac cath lab
  fullTime("dept-cath-lab", "role-physician-head", 1),
  fullTime("dept-cath-lab", "role-physician-consultant", 2),
  fullTime("dept-cath-lab", "role-physician-specialist", 2),
  fullTime("dept-cath-lab", "role-nurse-staff", 6),
  fullTime("dept-cath-lab", "role-technician-cath-lab", 4),
  fullTime("dept-cath-lab", "role-technician-radiology", 2),

  // Endoscopy
  fullTime("dept-endoscopy", "role-physician-head", 1),
  fullTime("dept-endoscopy", "role-physician-consultant", 2),
  fullTime("dept-endoscopy", "role-physician-specialist", 2),
  fullTime("dept-endoscopy", "role-nurse-staff", 6),
  fullTime("dept-endoscopy", "role-technician-endoscopy", 4),

  // Dialysis
  fullTime("dept-dialysis", "role-physician-head", 1),
  fullTime("dept-dialysis", "role-physician-consultant", 2),
  fullTime("dept-dialysis", "role-physician-specialist", 3),
  fullTime("dept-dialysis", "role-nurse-staff", 10),
  fullTime("dept-dialysis", "role-technician-dialysis", 8),
  fullTime("dept-dialysis", "role-technician-patient-care", 2),

  // Cardiology
  fullTime("dept-cardiology", "role-physician-head", 1),
  fullTime("dept-cardiology", "role-physician-consultant", 3),
  fullTime("dept-cardiology", "role-physician-specialist", 4),
  fullTime("dept-cardiology", "role-nurse-staff", 10),
  partTime("dept-cardiology", "role-nurse-staff", 4, "evening-pt", "Evening"),
  fullTime("dept-cardiology", "role-technician-ecg", 3),
  fullTime("dept-cardiology", "role-admin-ward-clerk", 2),

  // Oncology
  fullTime("dept-oncology", "role-physician-head", 1),
  fullTime("dept-oncology", "role-physician-consultant", 3),
  fullTime("dept-oncology", "role-physician-specialist", 4),
  fullTime("dept-oncology", "role-nurse-staff", 12),
  partTime("dept-oncology", "role-nurse-staff", 4, "evening-pt", "Evening"),
  fullTime("dept-oncology", "role-pharmacist-clinical", 1),
  fullTime("dept-oncology", "role-technician-pharmacy", 3),
  fullTime("dept-oncology", "role-technician-patient-care", 2),

  // Pediatrics
  fullTime("dept-pediatrics", "role-physician-head", 1),
  fullTime("dept-pediatrics", "role-physician-consultant", 3),
  fullTime("dept-pediatrics", "role-physician-specialist", 4),
  fullTime("dept-pediatrics", "role-nurse-staff", 12),
  partTime("dept-pediatrics", "role-nurse-staff", 4, "evening-pt", "Evening"),
  fullTime("dept-pediatrics", "role-technician-patient-care", 6),
  fullTime("dept-pediatrics", "role-technician-respiratory", 2),
  fullTime("dept-pediatrics", "role-admin-ward-clerk", 2),

  // Obstetrics & gynecology
  fullTime("dept-obgyn", "role-physician-head", 1),
  fullTime("dept-obgyn", "role-physician-consultant", 3),
  fullTime("dept-obgyn", "role-physician-specialist", 4),
  fullTime("dept-obgyn", "role-nurse-staff", 12),
  partTime("dept-obgyn", "role-nurse-staff", 4, "night-pt", "Night", 12, 2),
  fullTime("dept-obgyn", "role-nurse-midwife", 8),
  fullTime("dept-obgyn", "role-technician-ultrasound", 2),
  fullTime("dept-obgyn", "role-technician-patient-care", 4),
  fullTime("dept-obgyn", "role-admin-ward-clerk", 2),

  // Dental
  fullTime("dept-dental", "role-dentist-consultant", 1),
  fullTime("dept-dental", "role-dentist-specialist", 2),
  fullTime("dept-dental", "role-dentist-junior", 2),
  fullTime("dept-dental", "role-technician-dental", 2),
  fullTime("dept-dental", "role-technician-dental-assistant", 4),

  // Aesthetic clinic
  fullTime("dept-aesthetic-clinic", "role-dentist-consultant", 1),
  fullTime("dept-aesthetic-clinic", "role-dentist-specialist", 1),
  fullTime("dept-aesthetic-clinic", "role-dentist-junior", 1),
  fullTime("dept-aesthetic-clinic", "role-nurse-staff", 4),

  // Physiotherapy & rehabilitation
  fullTime("dept-physiotherapy", "role-therapist-specialist", 4),
  fullTime("dept-physiotherapy", "role-therapist-junior", 4),
  fullTime("dept-physiotherapy", "role-technician-physiotherapy", 4),
  fullTime("dept-physiotherapy", "role-admin-department-manager", 1),

  // Ophthalmology
  fullTime("dept-ophthalmology", "role-physician-head", 1),
  fullTime("dept-ophthalmology", "role-physician-consultant", 2),
  fullTime("dept-ophthalmology", "role-physician-specialist", 2),
  fullTime("dept-ophthalmology", "role-nurse-staff", 4),
  fullTime("dept-ophthalmology", "role-technician-ophthalmic", 3),

  // Pharmacy
  fullTime("dept-pharmacy", "role-pharmacist-clinical", 2),
  fullTime("dept-pharmacy", "role-pharmacist-community", 2),
  fullTime("dept-pharmacy", "role-pharmacist-junior", 4),
  fullTime("dept-pharmacy", "role-technician-pharmacy", 6),
  fullTime("dept-pharmacy", "role-admin-department-manager", 1),

  // Laboratory
  fullTime("dept-laboratory", "role-physician-head", 1),
  fullTime("dept-laboratory", "role-physician-consultant", 1),
  fullTime("dept-laboratory", "role-technician-laboratory", 12),
  fullTime("dept-laboratory", "role-technician-phlebotomy", 4),
  fullTime("dept-laboratory", "role-admin-department-manager", 1),

  // Radiology & imaging
  fullTime("dept-radiology", "role-physician-head", 1),
  fullTime("dept-radiology", "role-physician-consultant", 2),
  fullTime("dept-radiology", "role-technician-radiology", 10),
  fullTime("dept-radiology", "role-technician-ultrasound", 4),
  fullTime("dept-radiology", "role-admin-receptionist", 2),

  // Sterile processing
  fullTime("dept-cssd", "role-technician-cssd", 10),
  fullTime("dept-cssd", "role-admin-department-manager", 1),

  // Administration
  fullTime("dept-administration", "role-admin-hospital-administrator", 1),
  fullTime("dept-administration", "role-admin-department-manager", 2),
  fullTime("dept-administration", "role-admin-legal-counsel", 1),

  // Human resources
  fullTime("dept-human-resources", "role-admin-hr-manager", 1),
  fullTime("dept-human-resources", "role-admin-hr-officer", 3),

  // Finance & revenue cycle
  fullTime("dept-finance", "role-admin-finance-manager", 1),
  fullTime("dept-finance", "role-admin-accountant", 5),
  fullTime("dept-finance", "role-admin-billing-coding", 4),
  fullTime("dept-finance", "role-admin-insurance-claims", 3),

  // Health information
  fullTime("dept-health-information", "role-admin-medical-records", 5),
  fullTime("dept-health-information", "role-admin-billing-coding", 2),

  // Information technology
  fullTime("dept-it", "role-admin-it-manager", 1),
  fullTime("dept-it", "role-admin-it-support", 4),

  // Quality & compliance
  fullTime("dept-quality", "role-admin-quality-officer", 3),

  // Marketing & communications
  fullTime("dept-marketing", "role-admin-marketing-officer", 2),

  // Patient services
  fullTime("dept-patient-services", "role-admin-receptionist", 8),
  fullTime("dept-patient-services", "role-admin-patient-access", 6),
  fullTime("dept-patient-services", "role-admin-call-center", 4),
  fullTime("dept-patient-services", "role-admin-patient-relations", 3),
  fullTime("dept-patient-services", "role-admin-driver-porter", 4),

  // Facilities & engineering
  fullTime("dept-facilities", "role-admin-facilities-manager", 1),
  fullTime("dept-facilities", "role-admin-maintenance-technician", 10),
  fullTime("dept-facilities", "role-admin-driver-porter", 2),

  // Biomedical engineering
  fullTime("dept-biomedical-engineering", "role-admin-department-manager", 1),
  fullTime("dept-biomedical-engineering", "role-admin-biomedical-technician", 4),

  // Housekeeping
  fullTime("dept-housekeeping", "role-admin-housekeeping-supervisor", 3),
  fullTime("dept-housekeeping", "role-admin-housekeeping-attendant", 18),
  partTime(
    "dept-housekeeping",
    "role-admin-housekeeping-attendant",
    6,
    "evening-pt",
    "Evening",
  ),

  // Laundry
  fullTime("dept-laundry", "role-admin-laundry-supervisor", 1),
  fullTime("dept-laundry", "role-admin-laundry-attendant", 10),
  partTime("dept-laundry", "role-admin-laundry-attendant", 4, "evening-pt", "Evening"),

  // Security
  fullTime("dept-security", "role-admin-security-manager", 1),
  fullTime("dept-security", "role-admin-security-officer", 10),

  // Procurement & stores
  fullTime("dept-procurement", "role-admin-procurement-officer", 3),
  fullTime("dept-procurement", "role-admin-storekeeper", 4),

  // Catering
  fullTime("dept-catering", "role-admin-catering-supervisor", 2),
  fullTime("dept-catering", "role-admin-food-service-attendant", 12),
  partTime(
    "dept-catering",
    "role-admin-food-service-attendant",
    4,
    "evening-pt",
    "Evening",
  ),

  // Nursing leadership in every clinical department
  ...(
    [
      "dept-emergency",
      "dept-icu",
      "dept-inpatient-wards",
      "dept-outpatient-clinics",
      "dept-operating-rooms",
      "dept-cath-lab",
      "dept-endoscopy",
      "dept-dialysis",
      "dept-cardiology",
      "dept-oncology",
      "dept-pediatrics",
      "dept-obgyn",
      "dept-aesthetic-clinic",
      "dept-physiotherapy",
      "dept-ophthalmology",
    ] as const
  ).flatMap((departmentId) => [
    fullTime(departmentId, "role-nurse-manager", 1),
    fullTime(departmentId, "role-nurse-head", 1),
  ]),
];
