"use client";

import type { PlannerLookups } from "@/lib/planner";
import { plannerVerticals } from "@/lib/planner-verticals";
import type { PlacedRoom, PlannerCatalog, RoomTemplate } from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { useRoomViewModel } from "../hooks/use-room-view-model";
import { RoomAssetSection } from "./room-asset-section";
import { RoomBadges } from "./room-badges";
import { RoomDesignRequirements } from "./room-design-requirements";
import { RoomFooter } from "./room-footer";
import { RoomHeader } from "./room-header";
import { RoomInfectionControl } from "./room-infection-control";
import { RoomServiceSection } from "./room-service-section";
import { RoomSettings } from "./room-settings";
import { RoomUtilities } from "./room-utilities";

type RoomCardProps = {
  room: PlacedRoom;
  template: RoomTemplate;
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  expanded: boolean;
  onToggleExpanded: () => void;
  onRemove: () => void;
};

export function RoomCard({
  room,
  template,
  catalog,
  lookups,
  actions,
  expanded,
  onToggleExpanded,
  onRemove,
}: RoomCardProps) {
  const view = useRoomViewModel({ room, template, catalog, lookups });
  const showServices = catalog.vertical === "healthcare";

  return (
    <article
      id={`room-${room.id}`}
      className="flex h-full scroll-mt-32 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm"
    >
      <RoomHeader
        room={room}
        template={template}
        expanded={expanded}
        onRename={(name) => actions.renameRoom(room.id, name)}
        onToggleExpanded={onToggleExpanded}
        onRemove={onRemove}
      />

      <RoomBadges
        template={template}
        areaSqm={room.areaSqm}
        serviceCount={view.service.count}
        showServices={showServices}
        areaAssessment={
          catalog.vertical === "healthcare" ? view.design.area : undefined
        }
      />
      {expanded ? (
        <>
          <RoomSettings
            room={room}
            template={template}
            onChangeArea={(areaSqm) => actions.updateRoomArea(room.id, areaSqm)}
            areaAssessment={
              catalog.vertical === "healthcare" ? view.design.area : undefined
            }
          />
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
              />
              <RoomInfectionControl
                roomName={room.name}
                view={view.infectionControl}
                disclaimer={
                  plannerVerticals[catalog.vertical].infectionControlDisclaimer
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
            />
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
