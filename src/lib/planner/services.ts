import type {
  BuildingPlan,
  PlacedRoom,
  PlannerCatalog,
  RoomTemplate,
  ServiceTemplate,
} from "../types";

import { createServiceMap } from "./catalog";

export interface ServiceSummary {
  serviceUnits: number;
  distinctServices: number;
  clinicalUnits: number;
  pricedUnits: number;
  unpricedUnits: number;
  notBillableUnits: number;
  totalDurationMinutes: number;
  chargeEgp: number;
}

export interface ServiceScheduleRow {
  service: ServiceTemplate;
  quantity: number;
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

export function getRoomServiceUnits(room: PlacedRoom): number {
  return (room.services ?? []).reduce(
    (total, service) => total + service.quantity,
    0,
  );
}

export function calculateServiceSummary(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): ServiceSummary {
  const services = createServiceMap(catalog);
  const distinct = new Set<string>();
  let serviceUnits = 0;
  let clinicalUnits = 0;
  let pricedUnits = 0;
  let unpricedUnits = 0;
  let notBillableUnits = 0;
  let totalDurationMinutes = 0;
  let chargeEgp = 0;

  for (const room of building.rooms) {
    for (const placed of room.services ?? []) {
      const service = services.get(placed.serviceId);
      if (!service) {
        continue;
      }

      distinct.add(service.id);
      serviceUnits += placed.quantity;
      if (service.isClinical) {
        clinicalUnits += placed.quantity;
      }
      if (service.priceStatus === "Priced") {
        pricedUnits += placed.quantity;
        chargeEgp += (service.chargeAmountEgp ?? 0) * placed.quantity;
      } else if (service.priceStatus === "Unpriced") {
        unpricedUnits += placed.quantity;
      } else {
        notBillableUnits += placed.quantity;
      }
      totalDurationMinutes +=
        (service.durationMinutes ?? 0) * placed.quantity;
    }
  }

  return {
    serviceUnits,
    distinctServices: distinct.size,
    clinicalUnits,
    pricedUnits,
    unpricedUnits,
    notBillableUnits,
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
    { service: ServiceTemplate; quantity: number; roomIds: Set<string> }
  >();

  for (const room of building.rooms) {
    for (const placed of room.services ?? []) {
      const service = services.get(placed.serviceId);
      if (!service) {
        continue;
      }

      const existing = rows.get(service.id);
      if (existing) {
        existing.quantity += placed.quantity;
        existing.roomIds.add(room.id);
      } else {
        rows.set(service.id, {
          service,
          quantity: placed.quantity,
          roomIds: new Set([room.id]),
        });
      }
    }
  }

  return Array.from(rows.values())
    .map((row) => ({
      service: row.service,
      quantity: row.quantity,
      roomCount: row.roomIds.size,
      durationMinutes: (row.service.durationMinutes ?? 0) * row.quantity,
      chargeEgp:
        row.service.priceStatus === "Priced"
          ? (row.service.chargeAmountEgp ?? 0) * row.quantity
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
