import type { StaffingLineSeed } from "./types";

type LineOptions = {
  key: string;
  staffCount: number;
  shiftLabel?: string;
  hoursPerShift?: number;
  shiftsPerWeek?: number;
};

function line(
  departmentId: string,
  roleId: string,
  options: LineOptions,
): StaffingLineSeed {
  return {
    id: `line-${departmentId}-${roleId.replace(/^uni-role-/, "")}-${options.key}`,
    vertical: "universities",
    departmentId,
    roleId,
    shiftLabel: options.shiftLabel ?? "Day",
    employmentType: "full-time",
    staffCount: options.staffCount,
    hoursPerShift: options.hoursPerShift ?? 8,
    shiftsPerWeek: options.shiftsPerWeek ?? 6,
  };
}

/** Illustrative starter university staffing lines. */
export const universityStaffingLines: StaffingLineSeed[] = [
  line("uni-dept-medicine", "uni-role-professor", { key: "professors", staffCount: 8 }),
  line("uni-dept-medicine", "uni-role-clinical-instructor", { key: "clinical-instructors", staffCount: 6 }),
  line("uni-dept-medicine", "uni-role-medical-lab-technician", { key: "lab-technicians", staffCount: 6 }),
  line("uni-dept-computer-science", "uni-role-professor", { key: "professors", staffCount: 8 }),
  line("uni-dept-computer-science", "uni-role-computing-lab-technician", { key: "lab-technicians", staffCount: 4 }),
  line("uni-dept-business", "uni-role-professor", { key: "professors", staffCount: 8 }),
  line("uni-dept-business", "uni-role-business-lab-technician", { key: "lab-technicians", staffCount: 3 }),
  line("uni-dept-teaching-shared", "uni-role-lecturer", { key: "lecturers", staffCount: 12 }),
  line("uni-dept-teaching-shared", "uni-role-teaching-assistant", { key: "teaching-assistants", staffCount: 10 }),
  line("uni-dept-academic-admin", "uni-role-dean", { key: "deans", staffCount: 3 }),
  line("uni-dept-academic-admin", "uni-role-administrative-assistant", { key: "admin-assistants", staffCount: 3 }),
  line("uni-dept-library", "uni-role-librarian", { key: "librarians", staffCount: 5 }),
  line("uni-dept-library", "uni-role-library-assistant", { key: "library-assistants", staffCount: 8 }),
  line("uni-dept-student-services", "uni-role-student-affairs-officer", { key: "student-affairs", staffCount: 5 }),
  line("uni-dept-student-services", "uni-role-counsellor", { key: "counsellors", staffCount: 3 }),
  line("uni-dept-student-services", "uni-role-admissions-officer", { key: "admissions", staffCount: 4 }),
  line("uni-dept-administration", "uni-role-university-registrar", { key: "registrar", staffCount: 1 }),
  line("uni-dept-administration", "uni-role-finance-officer", { key: "finance", staffCount: 4 }),
  line("uni-dept-administration", "uni-role-hr-officer", { key: "hr", staffCount: 2 }),
  line("uni-dept-administration", "uni-role-administrative-assistant", { key: "admin-assistants", staffCount: 5 }),
  line("uni-dept-facilities", "uni-role-facilities-manager", { key: "manager", staffCount: 1 }),
  line("uni-dept-facilities", "uni-role-maintenance-technician", { key: "maintenance", staffCount: 6 }),
  line("uni-dept-facilities", "uni-role-electrician", { key: "electricians", staffCount: 3 }),
  line("uni-dept-facilities", "uni-role-security-officer", { key: "security", staffCount: 6, shiftLabel: "Rotating" }),
  line("uni-dept-facilities", "uni-role-cleaner", { key: "cleaners", staffCount: 12 }),
  line("uni-dept-facilities", "uni-role-it-support-officer", { key: "it-support", staffCount: 3 }),
  line("uni-dept-facilities", "uni-role-av-technician", { key: "av", staffCount: 2 }),
];
