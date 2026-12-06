import type {
  BuildingPlan,
  PlacedRoom,
  PlannerCatalog,
  RoomTemplate,
  ServiceTemplate,
} from "../types";

import { createServiceMap } from "./catalog";

export interface ServiceSummary {
  serviceCount: number;
  distinctServices: number;
  clinicalServiceCount: number;
  pricedServiceCount: number;
  unpricedServiceCount: number;
  notBillableServiceCount: number;
  totalDurationMinutes: number;
  chargeEgp: number;
}

export interface ServiceScheduleRow {
  service: ServiceTemplate;
  roomCount: number;
  durationMinutes: number;
  chargeEgp: number;
}
/**
 * A service is compatible with a room when it is room-based and either has an
 * exact room-template match or belongs to the room's physical category.
 */
export function isServiceCompatible(
  service: ServiceTemplate,
  room: RoomTemplate,
): boolean {
  if (!service.isRoomBased) {
    return false;
  }
  if (service.roomTemplateIds.length > 0) {
    return service.roomTemplateIds.includes(room.id);
  }
  return service.roomCategories.includes(room.category);
}

export function getCompatibleServices(
  catalog: PlannerCatalog,
  room: RoomTemplate,
): ServiceTemplate[] {
  const categoryOrder = new Map(
    catalog.serviceCategories.map((category, index) => [category.name, index]),
  );

  return catalog.serviceTemplates
    .filter((service) => isServiceCompatible(service, room))
    .sort(
      (a, b) =>
        (categoryOrder.get(a.category) ?? 999) -
          (categoryOrder.get(b.category) ?? 999) ||
        a.department.localeCompare(b.department) ||
        a.name.localeCompare(b.name),
    );
}

export function getRoomServiceCount(room: PlacedRoom): number {
  return (room.services ?? []).length;
}

export function calculateServiceSummary(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): ServiceSummary {
  const services = createServiceMap(catalog);
  const distinct = new Set<string>();
  let serviceCount = 0;
  let clinicalServiceCount = 0;
  let pricedServiceCount = 0;
  let unpricedServiceCount = 0;
  let notBillableServiceCount = 0;
  let totalDurationMinutes = 0;
  let chargeEgp = 0;

  for (const room of building.rooms) {
    for (const placed of room.services ?? []) {
      const service = services.get(placed.serviceId);
      if (!service) {
        continue;
      }

      distinct.add(service.id);
      serviceCount += 1;
      if (service.isClinical) {
        clinicalServiceCount += 1;
      }
      if (service.priceStatus === "Priced") {
        pricedServiceCount += 1;
        chargeEgp += service.chargeAmountEgp ?? 0;
      } else if (service.priceStatus === "Unpriced") {
        unpricedServiceCount += 1;
      } else {
        notBillableServiceCount += 1;
      }
      totalDurationMinutes += service.durationMinutes ?? 0;
    }
  }

  return {
    serviceCount,
    distinctServices: distinct.size,
    clinicalServiceCount,
    pricedServiceCount,
    unpricedServiceCount,
    notBillableServiceCount,
    totalDurationMinutes,
    chargeEgp,
  };
}

export function calculateServiceSchedule(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): ServiceScheduleRow[] {
  const services = createServiceMap(catalog);
  const categoryOrder = new Map(
    catalog.serviceCategories.map((category, index) => [category.name, index]),
  );
  const rows = new Map<
    string,
    { service: ServiceTemplate; roomIds: Set<string> }
  >();

  for (const room of building.rooms) {
    for (const placed of room.services ?? []) {
      const service = services.get(placed.serviceId);
      if (!service) {
        continue;
      }

      const existing = rows.get(service.id);
      if (existing) {
        existing.roomIds.add(room.id);
      } else {
        rows.set(service.id, {
          service,
          roomIds: new Set([room.id]),
        });
      }
    }
  }

  return Array.from(rows.values())
    .map((row) => ({
      service: row.service,
      roomCount: row.roomIds.size,
      durationMinutes:
        (row.service.durationMinutes ?? 0) * row.roomIds.size,
      chargeEgp:
        row.service.priceStatus === "Priced"
          ? (row.service.chargeAmountEgp ?? 0) * row.roomIds.size
          : 0,
    }))
    .sort(
      (a, b) =>
        (categoryOrder.get(a.service.category) ?? 999) -
          (categoryOrder.get(b.service.category) ?? 999) ||
        a.service.department.localeCompare(b.service.department) ||
        a.service.name.localeCompare(b.service.name),
    );
}
