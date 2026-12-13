import { assetsEntity } from "./entities/assets";
import { facilitiesEntity } from "./entities/facilities";
import { projectsEntity } from "./entities/projects";
import { reviewRequestsEntity } from "./entities/review-requests";
import { roomsEntity } from "./entities/rooms";
import { zonesEntity } from "./entities/zones";
import { isAdminEntityKey, type AdminEntityKey } from "./keys";
import type { AdminEntity, AdminGroup } from "./types";

export const adminEntities = {
  facilities: facilitiesEntity,
  zones: zonesEntity,
  projects: projectsEntity,
  assets: assetsEntity,
  rooms: roomsEntity,
  "review-requests": reviewRequestsEntity,
} satisfies Record<AdminEntityKey, AdminEntity>;

export type { AdminEntityKey };

export const adminEntityList: AdminEntity[] = Object.values(adminEntities);

export function getAdminEntity(key: string): AdminEntity | null {
  return isAdminEntityKey(key) ? adminEntities[key] : null;
}

const groupOrder: AdminGroup[] = ["Portfolio", "Planner catalog", "Inbox"];

export const adminNavGroups = groupOrder
  .map((group) => ({
    group,
    entities: adminEntityList.filter((entity) => entity.group === group),
  }))
  .filter((entry) => entry.entities.length > 0);
