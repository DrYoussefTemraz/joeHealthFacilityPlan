"use client";

import { useMemo } from "react";

import {
  getRoomAreaAssessment,
  getRoomBedClassId,
  getRoomBedCount,
  getRoomServiceCount,
  isRoomTemplateAllowedOnFloor,
  type PlannerLookups,
  type SiteSummary,
  type StaffingSummary,
} from "@/lib/planner";
import type {
  BuildingPlan,
  Floor,
  PlacedRoom,
  PlannerCatalog,
} from "@/lib/types";

import type { PlannerStepId, PlannerStepStatus } from "../planner-steps";

/**
 * The next place the planner should look when the user continues the plan.
 * It is derived, not persisted, so changing the plan always recalculates it.
 */
export type PlannerNextTask =
  | { step: "site" }
  | { step: "floors"; floor: Floor | null }
  | { step: "rooms"; room: PlacedRoom | null }
  | { step: "staffing" }
  | { step: "fitout"; room: PlacedRoom | null }
  | { step: "review" };

type UsePlannerProgressOptions = {
  building: BuildingPlan;
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  staffingSummary: StaffingSummary;
  siteSummary: SiteSummary;
  sortedFloors: Floor[];
};

type PlannerProgress = {
  statuses: Record<PlannerStepId, PlannerStepStatus>;
  totalRemainingCount: number;
  nextTask: PlannerNextTask;
};

/**
 * Turns plan state into step progress. Counts are framed as steps left to
 * complete, not as issues, so an empty plan reads as work to do rather than
 * a list of problems.
 */
export function usePlannerProgress({
  building,
  catalog,
  lookups,
  staffingSummary,
  siteSummary,
  sortedFloors,
}: UsePlannerProgressOptions): PlannerProgress {
  return useMemo(() => {
    function isRoomIncompatible(room: PlacedRoom): boolean {
      const template = lookups.roomMap.get(room.templateId);
      if (!template) {
        return false;
      }

      const floorKind =
        building.floors.find((floor) => floor.id === room.floorId)?.kind ??
        "upper";

      return !isRoomTemplateAllowedOnFloor(
        template,
        floorKind,
        catalog.vertical,
        room.oxygenTankVolumeL,
      );
    }

    const bedRoomSummary = building.rooms.flatMap((room) => {
      const template = lookups.roomMap.get(room.templateId);
      if (!template) {
        return [];
      }

      return [
        {
          room,
          template,
          bedCount: getRoomBedCount(room, template),
          bedClassId: getRoomBedClassId(room, template),
        },
      ];
    });

    const areaBelowMinimumRoomIds = new Set<string>();

    if (catalog.vertical === "healthcare") {
      for (const { room, template, bedCount, bedClassId } of bedRoomSummary) {
        const bedUnit = bedClassId
          ? lookups.bedClassMap.get(bedClassId)?.unitLabel
          : undefined;
        if (
          getRoomAreaAssessment(room.areaSqm, template, bedCount, bedUnit)
            .status === "below-minimum"
        ) {
          areaBelowMinimumRoomIds.add(room.id);
        }
      }
    }

    // Count each room once even when it has more than one open item.
    const roomDeficiencyIds = new Set<string>();
    for (const { room, bedCount, bedClassId } of bedRoomSummary) {
      if (
        bedCount > 0 &&
        (!bedClassId || !lookups.bedClassMap.has(bedClassId))
      ) {
        roomDeficiencyIds.add(room.id);
      }
    }
    for (const room of building.rooms) {
      if (isRoomIncompatible(room)) {
        roomDeficiencyIds.add(room.id);
      }
    }
    for (const roomId of areaBelowMinimumRoomIds) {
      roomDeficiencyIds.add(roomId);
    }
    const unequippedRoomCount = building.rooms.filter(
      (room) => room.assets.length === 0,
    ).length;
    const hasAnyService = building.rooms.some(
      (room) => getRoomServiceCount(room) > 0,
    );
    const unsetLayoutCount = sortedFloors.filter(
      (floor) => floor.grossAreaSqm <= 0,
    ).length;

    const siteRemainingCount =
      (siteSummary.isConfigured ? 0 : 1) +
      (siteSummary.isOverLimit ? 1 : 0);
    const floorsRemainingCount =
      (sortedFloors.length === 0 ? 1 : 0) + unsetLayoutCount;
    const roomsRemainingCount =
      (building.rooms.length === 0 ? 1 : 0) + roomDeficiencyIds.size;
    const staffingRemainingCount =
      staffingSummary.departmentCount === 0 &&
      staffingSummary.unassignedRoomCount === 0
        ? 1
        : staffingSummary.unassignedRoomCount;
    const fitoutRemainingCount =
      (building.rooms.length > 0 ? unequippedRoomCount : 0) +
      (catalog.vertical === "healthcare" &&
      building.rooms.length > 0 &&
      !hasAnyService
        ? 1
        : 0);
    const totalRemainingCount =
      siteRemainingCount +
      floorsRemainingCount +
      roomsRemainingCount +
      staffingRemainingCount +
      fitoutRemainingCount;

    const statuses: Record<PlannerStepId, PlannerStepStatus> = {
      site: {
        complete: siteRemainingCount === 0,
        remainingCount: siteRemainingCount,
      },
      floors: {
        complete: floorsRemainingCount === 0,
        remainingCount: floorsRemainingCount,
      },
      rooms: {
        complete: roomsRemainingCount === 0,
        remainingCount: roomsRemainingCount,
      },
      staffing: {
        complete: staffingRemainingCount === 0,
        remainingCount: staffingRemainingCount,
      },
      fitout: {
        complete:
          building.rooms.length > 0 &&
          unequippedRoomCount === 0 &&
          (catalog.vertical !== "healthcare" || hasAnyService),
        remainingCount: fitoutRemainingCount,
      },
      review: {
        complete: totalRemainingCount === 0,
        remainingCount: totalRemainingCount,
      },
    };

    let nextTask: PlannerNextTask = { step: "review" };

    if (siteRemainingCount > 0) {
      nextTask = { step: "site" };
    } else if (floorsRemainingCount > 0) {
      nextTask = {
        step: "floors",
        floor:
          sortedFloors.find((floor) => floor.grossAreaSqm <= 0) ??
          sortedFloors[0] ??
          null,
      };
    } else if (roomsRemainingCount > 0) {
      const roomIssue = building.rooms.find((room) =>
        roomDeficiencyIds.has(room.id),
      );
      nextTask = { step: "rooms", room: roomIssue ?? null };
    } else if (staffingRemainingCount > 0) {
      nextTask = { step: "staffing" };
    } else if (fitoutRemainingCount > 0) {
      const room =
        building.rooms.find((candidate) => candidate.assets.length === 0) ??
        (catalog.vertical === "healthcare" && !hasAnyService
          ? building.rooms[0]
          : undefined) ??
        null;
      nextTask = { step: "fitout", room };
    }

    return {
      statuses,
      totalRemainingCount,
      nextTask,
    };
  }, [building, catalog, lookups, siteSummary, sortedFloors, staffingSummary]);
}
