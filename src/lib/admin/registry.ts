import { assetsEntity } from "./entities/assets";
import { bedClassesEntity } from "./entities/bed-classes";
import { faqItemsEntity } from "./entities/faq-items";
import { facilitiesEntity } from "./entities/facilities";
import { projectsEntity } from "./entities/projects";
import { reviewRequestsEntity } from "./entities/review-requests";
import { roomsEntity } from "./entities/rooms";
import { serviceCategoriesEntity } from "./entities/service-categories";
import { serviceDepartmentsEntity } from "./entities/service-departments";
import { serviceSpecialtiesEntity } from "./entities/service-specialties";
import { servicesEntity } from "./entities/services";
import { staffingDepartmentsEntity } from "./entities/staffing-departments";
import { staffingLinesEntity } from "./entities/staffing-lines";
import { staffRolesEntity } from "./entities/staff-roles";
import { supportRequestsEntity } from "./entities/support-requests";
import { universityFieldsEntity } from "./entities/university-fields";
import { universityProgramsEntity } from "./entities/university-programs";
import { zonesEntity } from "./entities/zones";
import { isAdminEntityKey, type AdminEntityKey } from "./keys";
import type { AdminEntity, AdminGroup } from "./types";

export const adminEntities = {
  facilities: facilitiesEntity,
  zones: zonesEntity,
  projects: projectsEntity,
  assets: assetsEntity,
  "bed-classes": bedClassesEntity,
  rooms: roomsEntity,
  services: servicesEntity,
  "service-specialties": serviceSpecialtiesEntity,
  "service-departments": serviceDepartmentsEntity,
  "service-categories": serviceCategoriesEntity,
  "staffing-departments": staffingDepartmentsEntity,
  "staff-roles": staffRolesEntity,
  "staffing-lines": staffingLinesEntity,
  "university-fields": universityFieldsEntity,
  "university-programs": universityProgramsEntity,
  "review-requests": reviewRequestsEntity,
  "support-requests": supportRequestsEntity,
  "faq-items": faqItemsEntity,
} satisfies Record<AdminEntityKey, AdminEntity>;

export type { AdminEntityKey };

export const adminEntityList: AdminEntity[] = Object.values(adminEntities);

export function getAdminEntity(key: string): AdminEntity | null {
  return isAdminEntityKey(key) ? adminEntities[key] : null;
}

const groupOrder: AdminGroup[] = [
  "Portfolio",
  "Planner catalog",
  "Services",
  "Staffing",
  "Inbox",
  "Public site",
];

export const adminNavGroups = groupOrder
  .map((group) => ({
    group,
    entities: adminEntityList.filter((entity) => entity.group === group),
  }))
  .filter((entry) => entry.entities.length > 0);
