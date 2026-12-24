import type {
  StaffDiscipline,
  StaffEmploymentType,
  StaffingDepartmentType,
  StaffType,
} from "@/lib/types";

/** One full-time working week, used for every FTE calculation. */
export const FULL_TIME_WEEKLY_HOURS = 48;

export const STAFF_TYPES: StaffType[] = [
  "medical",
  "non-medical",
  "academic",
];

export const STAFF_DISCIPLINES: StaffDiscipline[] = [
  "physician",
  "nurse",
  "dentist",
  "pharmacist",
  "therapist",
  "medical-technician",
  "administration",
  "support",
  "front-office",
  "housekeeping",
  "food-beverage",
  "kitchen",
  "engineering",
  "security",
  "spa-recreation",
  "sales-marketing",
  "finance",
  "human-resources",
  "information-technology",
  "purchasing",
  "academic",
  "lab-technician",
  "librarian",
  "student-support",
];

export const HEALTHCARE_MEDICAL_DISCIPLINES: StaffDiscipline[] = [
  "physician",
  "nurse",
  "dentist",
  "pharmacist",
  "therapist",
  "medical-technician",
];

export const HEALTHCARE_NON_MEDICAL_DISCIPLINES: StaffDiscipline[] = [
  "administration",
  "support",
  "housekeeping",
  "engineering",
  "security",
  "sales-marketing",
  "finance",
  "human-resources",
  "information-technology",
  "purchasing",
];

export const HOSPITALITY_DISCIPLINES: StaffDiscipline[] = [
  "front-office",
  "housekeeping",
  "food-beverage",
  "kitchen",
  "engineering",
  "security",
  "spa-recreation",
  "sales-marketing",
  "finance",
  "human-resources",
  "information-technology",
  "purchasing",
  "administration",
  "support",
];

export const UNIVERSITY_ACADEMIC_DISCIPLINES: StaffDiscipline[] = [
  "academic",
];

export const UNIVERSITY_NON_ACADEMIC_DISCIPLINES: StaffDiscipline[] = [
  "lab-technician",
  "librarian",
  "student-support",
  "administration",
  "support",
  "housekeeping",
  "engineering",
  "security",
  "sales-marketing",
  "finance",
  "human-resources",
  "information-technology",
  "purchasing",
];

export const UNIVERSITY_DISCIPLINES: StaffDiscipline[] = [
  ...UNIVERSITY_ACADEMIC_DISCIPLINES,
  ...UNIVERSITY_NON_ACADEMIC_DISCIPLINES,
];

export const STAFFING_DEPARTMENT_TYPES: StaffingDepartmentType[] = [
  "clinical",
  "diagnostic",
  "support",
  "administrative",
  "rooms-division",
  "food-beverage",
  "operations",
  "wellness",
  "property",
  "academic",
  "library",
  "student-services",
];

export const HEALTHCARE_DEPARTMENT_TYPES: StaffingDepartmentType[] = [
  "clinical",
  "diagnostic",
  "support",
  "administrative",
];

export const HOSPITALITY_DEPARTMENT_TYPES: StaffingDepartmentType[] = [
  "rooms-division",
  "food-beverage",
  "operations",
  "wellness",
  "property",
  "administrative",
  "support",
];

export const UNIVERSITY_DEPARTMENT_TYPES: StaffingDepartmentType[] = [
  "academic",
  "library",
  "student-services",
  "support",
  "administrative",
];

export const STAFF_EMPLOYMENT_TYPES: StaffEmploymentType[] = [
  "full-time",
  "part-time",
];

export function isStaffDiscipline(value: string): value is StaffDiscipline {
  return STAFF_DISCIPLINES.includes(value as StaffDiscipline);
}

export function isStaffingDepartmentType(
  value: string,
): value is StaffingDepartmentType {
  return STAFFING_DEPARTMENT_TYPES.includes(value as StaffingDepartmentType);
}

export function isStaffEmploymentType(
  value: string,
): value is StaffEmploymentType {
  return STAFF_EMPLOYMENT_TYPES.includes(value as StaffEmploymentType);
}
