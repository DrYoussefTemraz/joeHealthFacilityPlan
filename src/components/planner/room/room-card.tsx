"use client";

import type { PlannerLookups } from "@/lib/planner";
import {
  getOxygenStorageRule,
  getRoomBathroomType,
  getRoomBedClassId,
  getRoomBedCount,
  getRoomStudentSeats,
  hasAccessibleBathroom,
  isRoomAccessible,
} from "@/lib/planner";
import { plannerVerticals } from "@/lib/planner-verticals";
import type {
  FloorKind,
  PlacedRoom,
  PlannerCatalog,
  RoomTemplate,
} from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { useRoomViewModel } from "../hooks/use-room-view-model";
import { RoomAssetSection } from "./room-asset-section";
import { RoomBadges } from "./room-badges";
import { RoomDesignRequirements } from "./room-design-requirements";
import { RoomEgyCodeProgram } from "./room-egy-code-program";
import { RoomFooter } from "./room-footer";
import { RoomHeader } from "./room-header";
import { RoomInfectionControl } from "./room-infection-control";
import { RoomServiceSection } from "./room-service-section";
import { RoomSettings } from "./room-settings";
import { RoomUtilities } from "./room-utilities";

type RoomCardSection = "full" | "program" | "fitout";

type RoomCardProps = {
  room: PlacedRoom;
  template: RoomTemplate;
  floorKind: FloorKind;
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  expanded: boolean;
  showToggle?: boolean;
  section?: RoomCardSection;
  readOnly?: boolean;
  canRemove?: boolean;
  onToggleExpanded: () => void;
  onRemove: () => void;
};

export function RoomCard({
  room,
  template,
  floorKind,
  catalog,
  lookups,
  actions,
  expanded,
  showToggle = true,
  section = "full",
  readOnly = false,
  canRemove = true,
  onToggleExpanded,
  onRemove,
}: RoomCardProps) {
  const view = useRoomViewModel({ room, template, catalog, lookups });
  const showServices = catalog.vertical === "healthcare";
  const bedCount = getRoomBedCount(room, template);
  const studentSeats = getRoomStudentSeats(room, template);
  const bathroomType = getRoomBathroomType(room, template);
  const accessibleBathroom = hasAccessibleBathroom(room, template);
  const accessible = isRoomAccessible(room, template);
  const bedClassId = getRoomBedClassId(room, template);
  const bedClass = bedClassId
    ? lookups.bedClassMap.get(bedClassId)
    : undefined;
  const oxygenRule = getOxygenStorageRule(
    template.id,
    room.oxygenTankVolumeL,
  );
  const oxygenPlacement = oxygenRule
    ? {
        label: oxygenRule.label,
        variant: !oxygenRule.allowedFloorKinds.includes(floorKind)
          ? ("crit" as const)
          : oxygenRule.placement === "unset"
            ? ("warn" as const)
            : ("neutral" as const),
      }
    : undefined;

  return (
    <article
      id={`room-${room.id}`}
      data-planner-room={room.id}
      data-planner-room-floor={room.floorId}
      className="flex h-full scroll-mt-64 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm"
    >
      <RoomHeader
        room={room}
        template={template}
        roomCategory={template.category}
        expanded={expanded}
        showToggle={showToggle}
        readOnly={readOnly}
        canRemove={canRemove}
        onRename={(name) => actions.renameRoom(room.id, name)}
        onToggleExpanded={onToggleExpanded}
        onRemove={onRemove}
      />

      <RoomBadges
        template={template}
        vertical={catalog.vertical}
        bedCount={bedCount}
        bedClass={bedClass}
        studentSeats={studentSeats}
        bathroomType={bathroomType}
        accessibleBathroom={accessibleBathroom}
        accessible={accessible}
        areaSqm={room.areaSqm}
        serviceCount={view.service.count}
        showServices={showServices}
        oxygenPlacement={oxygenPlacement}
        areaAssessment={
          catalog.vertical === "healthcare" ? view.design.area : undefined
        }
        egyCode={
          catalog.vertical === "healthcare" ? view.design.egyCode : undefined
        }
      />
      {expanded ? (
        <>
          {section !== "fitout" ? (
            <RoomSettings
              room={room}
              template={template}
              vertical={catalog.vertical}
              floorKind={floorKind}
              onChangeArea={(areaSqm) =>
                actions.updateRoomArea(room.id, areaSqm)
              }
              onChangeOxygenTankVolume={(volumeL) =>
                actions.setOxygenTankVolume(room.id, volumeL)
              }
              bedClasses={catalog.bedClasses}
              bedCount={bedCount}
              onChangeBedCount={(count) =>
                actions.setRoomBedCount(room.id, count)
              }
              onChangeBedClass={(classId) =>
                actions.setRoomBedClass(room.id, classId)
              }
              onResetBeds={() => actions.resetRoomBeds(room.id)}
              studentSeats={studentSeats}
              onChangeStudentSeats={(seats) =>
                actions.setRoomStudentSeats(room.id, seats)
              }
              onResetStudentSeats={() =>
                actions.resetRoomStudentSeats(room.id)
              }
              onChangeBathroomType={(type) =>
                actions.setRoomBathroomType(room.id, type)
              }
              onChangeAccessibleBathroom={(value) =>
                actions.setRoomAccessibleBathroom(room.id, value)
              }
              onChangeAccessible={(value) =>
                actions.setRoomAccessible(room.id, value)
              }
              staffingDepartments={catalog.staffingDepartments}
              onChangeStaffingDepartment={(departmentId) =>
                actions.setStaffingDepartment(room.id, departmentId)
              }
              openSettings={section === "program"}
              readOnly={readOnly}
              areaAssessment={
                catalog.vertical === "healthcare" ? view.design.area : undefined
              }
              egyCode={
                catalog.vertical === "healthcare"
                  ? view.design.egyCode
                  : undefined
              }
            />
          ) : null}

          {section === "program" ? (
            <>
              {catalog.vertical === "healthcare" ? (
                <RoomEgyCodeProgram
                  roomName={room.name}
                  egyCode={view.design.egyCode}
                  disclaimer={
                    plannerVerticals[catalog.vertical].egyCodeDisclaimer
                  }
                />
              ) : null}
              <p className="mt-3 rounded-xl bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">
                {catalog.vertical === "healthcare"
                  ? "Full iHFG and GAHAR-EgyCode design tabs, equipment, services, utilities and infection-control prompts are in Fit-out. Staffing is in Staffing & HR."
                  : catalog.vertical === "universities"
                    ? "Equipment and utilities are in Fit-out, staffing is in Staffing & HR, and programme coverage is in Review."
                    : "Equipment, utilities and design prompts are in Fit-out. Staffing is in Staffing & HR."}
              </p>
            </>
          ) : null}

          {section !== "program" ? (
            <>
              <RoomUtilities utilities={template.utilities} />

              {catalog.vertical === "healthcare" ? (
                <>
                  <RoomDesignRequirements
                    roomName={room.name}
                    view={view.design}
                    disclaimer={
                      plannerVerticals[catalog.vertical]
                        .designRequirementDisclaimer
                    }
                    egyCodeDisclaimer={
                      plannerVerticals[catalog.vertical].egyCodeDisclaimer
                    }
                  />
                  <RoomInfectionControl
                    roomName={room.name}
                    view={view.infectionControl}
                    disclaimer={
                      plannerVerticals[catalog.vertical]
                        .infectionControlDisclaimer
                    }
                  />
                </>
              ) : null}

              <RoomAssetSection
                roomName={room.name}
                view={view.asset}
                assetCategoryOrder={lookups.assetCategoryOrder}
                onAddAsset={(assetId) => actions.addAsset(room.id, assetId)}
                onChangeQuantity={(placedAssetId, delta) =>
                  actions.changeAssetQuantity(room.id, placedAssetId, delta)
                }
                onRemoveAsset={(placedAssetId) =>
                  actions.removeAsset(room.id, placedAssetId)
                }
                onSetAssetPriority={(placedAssetId, priority) =>
                  actions.setAssetPriority(room.id, placedAssetId, priority)
                }
                onResetAssetPriority={(placedAssetId) =>
                  actions.resetAssetPriority(room.id, placedAssetId)
                }
                onSetCategoryPriority={(category, priority) =>
                  actions.setCategoryPriority(room.id, category, priority)
                }
                onApplyCategoryPriorityToAll={(
                  category,
                  priority,
                  placedAssetIds,
                ) =>
                  actions.applyCategoryPriorityToAll(
                    room.id,
                    category,
                    priority,
                    placedAssetIds,
                  )
                }
                onAddRecommended={() =>
                  actions.addRecommended(room.id, view.asset.recommended)
                }
                onAddRecommendedItem={(assetId, quantity) =>
                  actions.addRecommendedItem(room.id, assetId, quantity)
                }
                readOnly={readOnly}
              />

              {showServices ? (
                <RoomServiceSection
                  roomName={room.name}
                  departmentCode={room.serviceDepartmentCode}
                  view={view.service}
                  serviceDepartments={catalog.serviceDepartments}
                  serviceCategories={catalog.serviceCategories}
                  serviceSpecialties={catalog.serviceSpecialties}
                  onDepartmentChange={(departmentCode) =>
                    actions.setServiceDepartment(room.id, departmentCode)
                  }
                  onAddService={(serviceId) =>
                    actions.addService(room.id, serviceId)
                  }
                  onRemoveService={(placedServiceId) =>
                    actions.removeService(room.id, placedServiceId)
                  }
                  readOnly={readOnly}
                />
              ) : null}
            </>
          ) : null}
        </>
      ) : null}

      <RoomFooter
        assetQuantity={view.asset.quantity}
        assetCostCents={view.asset.costCents}
      />
    </article>
  );
}
