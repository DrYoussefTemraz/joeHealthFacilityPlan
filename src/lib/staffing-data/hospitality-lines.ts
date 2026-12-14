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
    id: `line-${departmentId}-${roleId.replace(/^hotel-role-/, "")}-${options.key}`,
    vertical: "hospitality",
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

/** Illustrative starter hotel staffing. */
export const hospitalityStaffingLines: StaffingLineSeed[] = [
  // General administration
  fullTime("hotel-dept-administration", "hotel-role-general-manager", 1),
  fullTime("hotel-dept-administration", "hotel-role-department-manager", 1),

  // Front office
  fullTime("hotel-dept-front-office", "hotel-role-front-office-manager", 1),
  fullTime(
    "hotel-dept-front-office",
    "hotel-role-assistant-front-office-manager",
    1,
  ),
  fullTime("hotel-dept-front-office", "hotel-role-receptionist", 10),
  partTime(
    "hotel-dept-front-office",
    "hotel-role-receptionist",
    4,
    "evening-pt",
    "Evening",
  ),
  fullTime("hotel-dept-front-office", "hotel-role-night-auditor", 2, "night"),
  fullTime("hotel-dept-front-office", "hotel-role-concierge", 2),
  fullTime("hotel-dept-front-office", "hotel-role-bell-attendant", 3),
  fullTime("hotel-dept-front-office", "hotel-role-reservations-agent", 2),
  fullTime("hotel-dept-front-office", "hotel-role-guest-relations-officer", 2),
  fullTime("hotel-dept-front-office", "hotel-role-operator", 2),
  fullTime("hotel-dept-front-office", "hotel-role-cashier", 2),

  // Housekeeping
  fullTime("hotel-dept-housekeeping", "hotel-role-executive-housekeeper", 1),
  fullTime("hotel-dept-housekeeping", "hotel-role-housekeeping-supervisor", 3),
  fullTime("hotel-dept-housekeeping", "hotel-role-room-attendant", 20),
  partTime(
    "hotel-dept-housekeeping",
    "hotel-role-room-attendant",
    8,
    "evening-pt",
    "Evening",
  ),
  fullTime("hotel-dept-housekeeping", "hotel-role-public-area-attendant", 8),
  fullTime("hotel-dept-housekeeping", "hotel-role-houseman", 6),
  fullTime("hotel-dept-housekeeping", "hotel-role-linen-room-attendant", 2),

  // Laundry
  fullTime("hotel-dept-laundry", "hotel-role-laundry-manager", 1),
  fullTime("hotel-dept-laundry", "hotel-role-laundry-attendant", 8),
  partTime(
    "hotel-dept-laundry",
    "hotel-role-laundry-attendant",
    4,
    "evening-pt",
    "Evening",
  ),
  fullTime("hotel-dept-laundry", "hotel-role-tailor", 1),

  // Food & beverage
  fullTime("hotel-dept-food-beverage", "hotel-role-fnb-manager", 1),
  fullTime("hotel-dept-food-beverage", "hotel-role-restaurant-manager", 2),
  fullTime("hotel-dept-food-beverage", "hotel-role-fnb-supervisor", 4),
  fullTime("hotel-dept-food-beverage", "hotel-role-waiter", 20),
  partTime(
    "hotel-dept-food-beverage",
    "hotel-role-waiter",
    8,
    "evening-pt",
    "Evening",
  ),
  fullTime("hotel-dept-food-beverage", "hotel-role-bartender", 4),
  fullTime("hotel-dept-food-beverage", "hotel-role-host", 3),
  fullTime("hotel-dept-food-beverage", "hotel-role-banquet-server", 6),
  fullTime("hotel-dept-food-beverage", "hotel-role-room-service-attendant", 4),
  fullTime("hotel-dept-food-beverage", "hotel-role-cashier", 2),

  // Kitchen
  fullTime("hotel-dept-kitchen", "hotel-role-executive-chef", 1),
  fullTime("hotel-dept-kitchen", "hotel-role-sous-chef", 2),
  fullTime("hotel-dept-kitchen", "hotel-role-chef-de-partie", 6),
  fullTime("hotel-dept-kitchen", "hotel-role-commis-chef", 12),
  fullTime("hotel-dept-kitchen", "hotel-role-pastry-chef", 3),
  fullTime("hotel-dept-kitchen", "hotel-role-steward", 8),
  partTime(
    "hotel-dept-kitchen",
    "hotel-role-steward",
    4,
    "evening-pt",
    "Evening",
  ),

  // Engineering & maintenance
  fullTime("hotel-dept-engineering", "hotel-role-chief-engineer", 1),
  fullTime("hotel-dept-engineering", "hotel-role-maintenance-technician", 10),
  fullTime("hotel-dept-engineering", "hotel-role-painter", 2),
  fullTime("hotel-dept-engineering", "hotel-role-gardener", 3),

  // Security
  fullTime("hotel-dept-security", "hotel-role-security-manager", 1),
  fullTime("hotel-dept-security", "hotel-role-security-officer", 8),
  fullTime("hotel-dept-security", "hotel-role-cctv-operator", 2),

  // Spa & recreation
  fullTime("hotel-dept-spa", "hotel-role-spa-manager", 1),
  fullTime("hotel-dept-spa", "hotel-role-spa-therapist", 8),
  fullTime("hotel-dept-spa", "hotel-role-fitness-instructor", 3),
  fullTime("hotel-dept-spa", "hotel-role-pool-attendant", 4),
  fullTime("hotel-dept-spa", "hotel-role-lifeguard", 4),

  // Sales & marketing
  fullTime("hotel-dept-sales-marketing", "hotel-role-director-of-sales", 1),
  fullTime("hotel-dept-sales-marketing", "hotel-role-sales-manager", 2),
  fullTime("hotel-dept-sales-marketing", "hotel-role-marketing-coordinator", 2),
  fullTime("hotel-dept-sales-marketing", "hotel-role-revenue-manager", 1),

  // Finance
  fullTime("hotel-dept-finance", "hotel-role-financial-controller", 1),
  fullTime("hotel-dept-finance", "hotel-role-accountant", 4),

  // Human resources
  fullTime("hotel-dept-human-resources", "hotel-role-hr-manager", 1),
  fullTime("hotel-dept-human-resources", "hotel-role-hr-officer", 2),
  fullTime("hotel-dept-human-resources", "hotel-role-training-manager", 1),

  // Information technology
  fullTime("hotel-dept-it", "hotel-role-it-manager", 1),
  fullTime("hotel-dept-it", "hotel-role-it-support", 2),

  // Purchasing & stores
  fullTime("hotel-dept-purchasing", "hotel-role-purchasing-officer", 2),
  fullTime("hotel-dept-purchasing", "hotel-role-storekeeper", 3),
];
