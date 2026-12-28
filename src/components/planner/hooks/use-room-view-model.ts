"use client";

import { useMemo } from "react";

import {
  ASSET_PRIORITY_ORDER,
  INFECTION_CONTROL_CONFIDENCE_ORDER,
  getCategoryAssetPriority,
  getCompatibleAssets,
  getCompatibleServices,
  getPlacedAssetPriority,
  getRecommendedAssets,
  getRoomAreaAssessment,
  getRoomBedClassId,
  getRoomBedCount,
  getRoomEgyCodeAreaAssessment,
  groupRoomDesignRequirements,
  groupRoomInfectionControl,
  isHighRiskRoom,
  lowestDesignConfidence,
  oldestDesignVerification,
  resolveRoomDesignRequirements,
  resolveRoomEgyCodeSpec,
  resolveRoomInfectionControl,
  type PlannerLookups,
} from "@/lib/planner";
import type {
  InfectionControlConfidence,
  PlacedRoom,
  PlannerCatalog,
  RoomTemplate,
} from "@/lib/types";

import type {
  PlannerOption,
  RoomAssetGroup,
  RoomAssetPriorityGroup,
  RoomAssetRow,
  RoomAssetView,
  RoomDesignRequirementView,
  RoomInfectionControlView,
  RoomServiceRow,
  RoomServiceView,
  RoomView,
} from "../room/types";

type UseRoomViewModelOptions = {
  room: PlacedRoom;
  template: RoomTemplate;
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
};

export function useRoomViewModel({
  room,
  template,
  catalog,
  lookups,
}: UseRoomViewModelOptions): RoomView {
  const recommended = useMemo(
    () => getRecommendedAssets(catalog, template),
    [catalog, template],
  );

  const compatibleAssets = useMemo(
    () => getCompatibleAssets(catalog, template),
    [catalog, template],
  );

  const compatibleServices = useMemo(
    () => getCompatibleServices(catalog, template),
    [catalog, template],
  );

  const assetRows = useMemo<RoomAssetRow[]>(
    () =>
      room.assets.flatMap((placed) => {
        const asset = lookups.assetMap.get(placed.assetId);
        return asset
          ? [
              {
                placed,
                asset,
                priority: getPlacedAssetPriority(placed, asset, room),
                isPriorityOverride: placed.priority !== undefined,
              },
            ]
          : [];
      }),
    [lookups.assetMap, room],
  );

  const assetGroups = useMemo<RoomAssetGroup[]>(
    () =>
      lookups.assetCategoryOrder
        .map((category) => {
          const rows = assetRows.filter(
            (row) => row.asset.category === category,
          );
          return {
            category,
            rows,
            quantity: rows.reduce(
              (total, row) => total + row.placed.quantity,
              0,
            ),
            costCents: rows.reduce(
              (total, row) =>
                total + row.asset.unitCostCents * row.placed.quantity,
              0,
            ),
            categoryPriority: getCategoryAssetPriority(room, category),
            hasPriorityOverrides: rows.some(
              (row) => row.isPriorityOverride,
            ),
          };
        })
        .filter((group) => group.rows.length > 0),
    [assetRows, lookups.assetCategoryOrder, room],
  );

  const assetPriorityGroups = useMemo<RoomAssetPriorityGroup[]>(
    () =>
      ASSET_PRIORITY_ORDER.map((priority) => {
        const rows = assetRows.filter((row) => row.priority === priority);
        return {
          priority,
          rows,
          quantity: rows.reduce(
            (total, row) => total + row.placed.quantity,
            0,
          ),
          costCents: rows.reduce(
            (total, row) =>
              total + row.asset.unitCostCents * row.placed.quantity,
            0,
          ),
        };
      }).filter((group) => group.rows.length > 0),
    [assetRows],
  );

  const placedAssetIds = useMemo(
    () => new Set(room.assets.map((asset) => asset.assetId)),
    [room.assets],
  );

  const assetQuantity = useMemo(
    () => room.assets.reduce((total, asset) => total + asset.quantity, 0),
    [room.assets],
  );

  const assetCostCents = useMemo(
    () =>
      assetRows.reduce(
        (total, row) =>
          total + row.asset.unitCostCents * row.placed.quantity,
        0,
      ),
    [assetRows],
  );

  const serviceRows = useMemo<RoomServiceRow[]>(() => {
    const categoryOrder = new Map(
      lookups.serviceCategoryOrder.map((category, index) => [
        category,
        index,
      ]),
    );

    return (room.services ?? [])
      .flatMap((placed) => {
        const service = lookups.serviceMap.get(placed.serviceId);
        return service
          ? [
              {
                placedServiceId: placed.id,
                service,
              },
            ]
          : [];
      })
      .sort(
        (a, b) =>
          (categoryOrder.get(a.service.category) ?? 999) -
            (categoryOrder.get(b.service.category) ?? 999) ||
          a.service.name.localeCompare(b.service.name),
      );
  }, [lookups.serviceCategoryOrder, lookups.serviceMap, room.services]);

  const serviceCount = serviceRows.length;

  const serviceChargeEgp = useMemo(
    () =>
      serviceRows.reduce(
        (total, row) =>
          total +
          (row.service.priceStatus === "Priced"
            ? (row.service.chargeAmountEgp ?? 0)
            : 0),
        0,
      ),
    [serviceRows],
  );

  const placedServiceIds = useMemo(
    () =>
      new Set((room.services ?? []).map((service) => service.serviceId)),
    [room.services],
  );

  const departmentOptions = useMemo<PlannerOption[]>(() => {
    const codes = new Set(
      compatibleServices.map((service) => service.departmentCode),
    );
    const options = catalog.serviceDepartments
      .filter((department) => codes.has(department.code))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((department) => ({
        value: department.code,
        label: department.name,
      }));

    if (
      room.serviceDepartmentCode &&
      !options.some(
        (option) => option.value === room.serviceDepartmentCode,
      )
    ) {
      const current = catalog.serviceDepartments.find(
        (department) => department.code === room.serviceDepartmentCode,
      );
      if (current) {
        return [
          { value: current.code, label: current.name },
          ...options,
        ];
      }
    }

    return options;
  }, [
    catalog.serviceDepartments,
    compatibleServices,
    room.serviceDepartmentCode,
  ]);

  const infectionControlMeasures = useMemo(
    () => resolveRoomInfectionControl(catalog, template),
    [catalog, template],
  );

  const infectionControlGroups = useMemo(
    () => groupRoomInfectionControl(infectionControlMeasures),
    [infectionControlMeasures],
  );

  const infectionControl: RoomInfectionControlView = {
    measures: infectionControlMeasures,
    groups: infectionControlGroups,
    isHighRisk: isHighRiskRoom(template),
    count: infectionControlMeasures.length,
    mandatoryCount: infectionControlMeasures.filter(
      (measure) => measure.requirement === "mandatory",
    ).length,
    domainCount: new Set(
      infectionControlMeasures.map((measure) => measure.domain),
    ).size,
    lowestConfidence: infectionControlMeasures.reduce<
      InfectionControlConfidence | null
    >(
      (lowest, measure) =>
        lowest === null ||
        INFECTION_CONTROL_CONFIDENCE_ORDER.indexOf(measure.confidence) >
          INFECTION_CONTROL_CONFIDENCE_ORDER.indexOf(lowest)
          ? measure.confidence
          : lowest,
      null,
    ),
    oldestVerification: infectionControlMeasures.reduce<string | null>(
      (oldest, measure) =>
        oldest === null || measure.lastVerifiedAt < oldest
          ? measure.lastVerifiedAt
          : oldest,
      null,
    ),
  };

  const designRequirements = useMemo(
    () => resolveRoomDesignRequirements(catalog, template),
    [catalog, template],
  );

  const designGroups = useMemo(
    () => groupRoomDesignRequirements(designRequirements),
    [designRequirements],
  );

  const bedCount = getRoomBedCount(room, template);
  const bedUnit = lookups.bedClassMap.get(
    getRoomBedClassId(room, template) ?? "",
  )?.unitLabel;
  const egyCodeSpec = resolveRoomEgyCodeSpec(catalog, template);
  const egyCodeArea = getRoomEgyCodeAreaAssessment(
    room.areaSqm,
    egyCodeSpec,
    bedCount,
  );

  const design: RoomDesignRequirementView = {
    requirements: designRequirements,
    groups: designGroups,
    area: getRoomAreaAssessment(room.areaSqm, template, bedCount, bedUnit),
    count: designRequirements.length,
    criticalCount: designRequirements.filter(
      (requirement) => requirement.priority === "critical",
    ).length,
    priority1Count: designRequirements.filter(
      (requirement) => requirement.priority === "priority-1",
    ).length,
    priority2Count: designRequirements.filter(
      (requirement) => requirement.priority === "priority-2",
    ).length,
    sectionCount: designGroups.length,
    lowestConfidence: lowestDesignConfidence(designRequirements),
    oldestVerification: oldestDesignVerification(designRequirements),
    egyCode: {
      spec: egyCodeSpec,
      area: egyCodeArea,
    },
    isMapped:
      template.ihfgMatchType !== undefined &&
      template.ihfgMatchType !== "unmapped" &&
      Boolean(template.ihfgCode),
    ihfgCode: template.ihfgCode,
  };

  const asset: RoomAssetView = {
    rows: assetRows,
    groups: assetGroups,
    priorityGroups: assetPriorityGroups,
    compatibleAssets,
    placedAssetIds,
    recommended,
    quantity: assetQuantity,
    costCents: assetCostCents,
  };

  const service: RoomServiceView = {
    rows: serviceRows,
    placedServiceIds,
    departmentOptions,
    compatibleServices,
    count: serviceCount,
    chargeEgp: serviceChargeEgp,
  };

  return { asset, service, infectionControl, design };
}
