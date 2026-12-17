import type {
  ServiceDepartmentType,
  ServiceFamily,
  ServicePriceStatus,
} from "@/lib/types";

import type { AdminOption } from "./types";

/** Mirrors the allowed values enforced by `prisma/import-services.ts`. */

export const SERVICE_FAMILIES: readonly ServiceFamily[] = [
  "Clinical",
  "Diagnostic",
  "Ancillary",
  "Administrative",
  "Support",
];

export const SERVICE_DEPARTMENT_TYPES: readonly ServiceDepartmentType[] = [
  "OPD",
  "IPD",
  "ER",
  "Day Case",
  "Diagnostic",
  "Ancillary",
  "PAD",
  "Support",
  "Home Care",
  "Telemedicine",
];

export const SERVICE_SETTINGS = [
  "Outpatient",
  "Inpatient",
  "Both",
  "Emergency",
  "Home",
  "Remote",
  "Facility-wide",
] as const;

export const SERVICE_UNITS = [
  "Visit",
  "Session",
  "Procedure",
  "Test",
  "Exam",
  "Day",
  "Bed-day",
  "Package",
  "Each",
  "Hour",
  "Case",
  "Trip",
] as const;

export const SERVICE_PRICE_STATUSES: readonly ServicePriceStatus[] = [
  "Priced",
  "Unpriced",
  "Not Billable",
];

export const SERVICE_DATA_QUALITIES = [
  "Source",
  "Source + planning estimate",
  "Curated",
  "Curated + planning estimate",
] as const;

export const serviceFamilyLabels: Record<ServiceFamily, string> = {
  Clinical: "Clinical",
  Diagnostic: "Diagnostic",
  Ancillary: "Ancillary",
  Administrative: "Administrative",
  Support: "Support",
};

export const serviceDepartmentTypeLabels: Record<
  ServiceDepartmentType,
  string
> = {
  OPD: "Outpatient department",
  IPD: "Inpatient department",
  ER: "Emergency",
  "Day Case": "Day case",
  Diagnostic: "Diagnostic",
  Ancillary: "Ancillary",
  PAD: "Pre-admission",
  Support: "Support",
  "Home Care": "Home care",
  Telemedicine: "Telemedicine",
};

function toOptions(values: readonly string[]): AdminOption[] {
  return values.map((value) => ({ value, label: value }));
}

export const serviceFamilyOptions: AdminOption[] = toOptions(SERVICE_FAMILIES);

export const serviceDepartmentTypeOptions: AdminOption[] = SERVICE_DEPARTMENT_TYPES.map(
  (value) => ({ value, label: serviceDepartmentTypeLabels[value] }),
);

export const serviceSettingOptions: AdminOption[] = toOptions(SERVICE_SETTINGS);

export const serviceUnitOptions: AdminOption[] = toOptions(SERVICE_UNITS);

export const servicePriceStatusOptions: AdminOption[] = toOptions(
  SERVICE_PRICE_STATUSES,
);

export const serviceDataQualityOptions: AdminOption[] = toOptions(
  SERVICE_DATA_QUALITIES,
);
