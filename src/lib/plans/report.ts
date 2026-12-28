import {
  ACTION_NODE_KIND_LABELS,
  calculateBillOfMaterials,
  calculateBuildingSummary,
  calculateServiceSchedule,
  calculateServiceSummary,
  calculateSiteSummary,
  createPlannerLookups,
  getPlacedAssetPriority,
  getRoomBedClass,
  getRoomBedClassId,
  getRoomBedCount,
  getRoomStudentSeats,
  getRoomBathroomType,
  hasAccessibleBathroom,
  isRoomAccessible,
  summarizeAccessibility,
  summarizeDesignRequirements,
  summarizeEgyCode,
  summarizeInfectionControl,
  summarizeStaffing,
  summarizeUniversityCoverage,
} from "@/lib/planner";
import type {
  AccessibilitySummary,
  ActionFlowNodeKind,
  AssetCategory,
  AssetPriority,
  BathroomType,
  BuildingPlan,
  DesignRequirementRoomSummary,
  DesignRequirementSummary,
  EgyCodeRoomSummary,
  EgyCodeSummary,
  FloorKind,
  InfectionControlRoomSummary,
  InfectionControlSummary,
  PlannerCatalog,
  RoomAreaAssessment,
  UniversityCoverageSummary,
} from "@/lib/types";
import type {
  BillOfMaterialsRow,
  BuildingSummary,
} from "@/lib/planner/assets";
import type {
  ServiceScheduleRow,
  ServiceSummary,
} from "@/lib/planner/services";
import type { SiteSummary } from "@/lib/planner/site";
import type { StaffingSummary } from "@/lib/planner/staffing";
import { getRoomAreaAssessment } from "@/lib/planner/design-requirements";

export interface PlanReportRoomAsset {
  name: string;
  category: AssetCategory;
  priority: AssetPriority;
  quantity: number;
  unitCostCents: number;
  extendedCostCents: number;
}

export interface PlanReportRoomService {
  name: string;
  department: string;
  category: string;
  unit: string;
  priceStatus: string;
  chargeAmountEgp: number | null;
  durationMinutes: number | null;
}

export interface PlanReportRoom {
  id: string;
  name: string;
  templateId: string;
  templateName: string;
  category: string;
  floorId: string;
  floorName: string;
  level: number;
  areaSqm: number;
  bedCount: number;
  bedClassId: string | null;
  bedClassName: string | null;
  studentSeats: number;
  bathroomType: BathroomType;
  accessible: boolean;
  accessibleBathroom: boolean;
  oxygenTankVolumeL: number | null;
  staffingDepartmentName: string | null;
  areaAssessment: RoomAreaAssessment | null;
  design: DesignRequirementRoomSummary | null;
  egyCode: EgyCodeRoomSummary | null;
  ipc: InfectionControlRoomSummary | null;
  assets: PlanReportRoomAsset[];
  services: PlanReportRoomService[];
}

export interface PlanReportFloor {
  id: string;
  name: string;
  level: number;
  kind: FloorKind;
  grossAreaSqm: number;
  parkingSpaces: number | null;
  nonRoomAreas: Array<{ label: string; areaSqm: number }>;
  roomCount: number;
  netRoomAreaSqm: number;
  rooms: PlanReportRoom[];
}

export interface PlanReportActionNode {
  id: string;
  kind: ActionFlowNodeKind;
  kindLabel: string;
  text: string;
  x: number;
  y: number;
}

export interface PlanReportActionEdge {
  id: string;
  fromText: string;
  toText: string;
  label: string | null;
}

export interface PlanReport {
  reportTitle: string;
  generatedAt: string;
  vertical: PlannerCatalog["vertical"];
  building: BuildingPlan;
  summary: BuildingSummary;
  site: SiteSummary;
  floors: PlanReportFloor[];
  rooms: PlanReportRoom[];
  billOfMaterials: BillOfMaterialsRow[];
  serviceSchedule: ServiceScheduleRow[];
  serviceSummary: ServiceSummary | null;
  staffing: StaffingSummary;
  accessibility: AccessibilitySummary;
  universityCoverage: UniversityCoverageSummary | null;
  designRequirements: DesignRequirementSummary | null;
  egyCode: EgyCodeSummary | null;
  infectionControl: InfectionControlSummary | null;
  actionFlow: {
    nodes: PlanReportActionNode[];
    edges: PlanReportActionEdge[];
  };
}

/**
 * Build the structured view of a saved plan used by the PDF export and the
 * admin review page. All figures come from the pure planner modules so the
 * report can never drift from the planner UI.
 */
export function buildPlanReport(
  building: BuildingPlan,
  catalog: PlannerCatalog,
  generatedAt: Date = new Date(),
): PlanReport {
  const lookups = createPlannerLookups(catalog);
  const summary = calculateBuildingSummary(building, catalog);
  const site = calculateSiteSummary(building);
  const billOfMaterials = calculateBillOfMaterials(building, catalog);
  const serviceSchedule = calculateServiceSchedule(building, catalog);
  const serviceSummary =
    catalog.vertical === "healthcare"
      ? calculateServiceSummary(building, catalog)
      : null;
  const staffing = summarizeStaffing(building, catalog);
  const accessibility = summarizeAccessibility(building, catalog);
  const universityCoverage =
    catalog.vertical === "universities"
      ? summarizeUniversityCoverage(building, catalog)
      : null;
  const designRequirements =
    catalog.vertical === "healthcare"
      ? summarizeDesignRequirements(building, catalog)
      : null;
  const egyCode =
    catalog.vertical === "healthcare"
      ? summarizeEgyCode(building, catalog)
      : null;
  const infectionControl =
    catalog.vertical === "healthcare"
      ? summarizeInfectionControl(building, catalog)
      : null;

  const designByRoom = new Map(
    (designRequirements?.rooms ?? []).map((room) => [room.roomId, room]),
  );
  const egyCodeByRoom = new Map(
    (egyCode?.rooms ?? []).map((room) => [room.roomId, room]),
  );
  const ipcByRoom = new Map(
    (infectionControl?.rooms ?? []).map((room) => [room.roomId, room]),
  );
  const staffingDepartmentNames = new Map(
    catalog.staffingDepartments.map((department) => [
      department.id,
      department.name,
    ]),
  );

  const sortedFloors = [...building.floors].sort((a, b) => a.level - b.level);
  const floorNameById = new Map(
    sortedFloors.map((floor) => [floor.id, floor.name]),
  );

  const reportRooms: PlanReportRoom[] = building.rooms.map((room) => {
    const template = lookups.roomMap.get(room.templateId);
    const templateName = template?.name ?? room.templateId;
    const category = template?.category ?? "unknown";
    const floorId = room.floorId;
    const floorName = floorNameById.get(room.floorId) ?? "Unassigned floor";
    const level =
      sortedFloors.find((floor) => floor.id === room.floorId)?.level ?? 0;

    const bedCount = template ? getRoomBedCount(room, template) : 0;
    const bedClassId =
      template ? getRoomBedClassId(room, template) ?? null : null;
    const bedClass = template
      ? getRoomBedClass(room, template, lookups.bedClassMap)
      : undefined;
    const studentSeats = template
      ? getRoomStudentSeats(room, template)
      : 0;
    const bathroomType = template
      ? getRoomBathroomType(room, template)
      : room.bathroomType ?? "none";
    const accessible = template
      ? isRoomAccessible(room, template)
      : Boolean(room.accessible);
    const accessibleBathroom = template
      ? hasAccessibleBathroom(room, template)
      : Boolean(room.accessibleBathroom);

    const staffingDepartmentId =
      room.staffingDepartmentId ?? template?.defaultStaffingDepartmentId;
    const staffingDepartmentName = staffingDepartmentId
      ? staffingDepartmentNames.get(staffingDepartmentId) ?? null
      : null;

    const assets: PlanReportRoomAsset[] = room.assets.flatMap((placed) => {
      const asset = lookups.assetMap.get(placed.assetId);
      if (!asset) {
        return [];
      }
      const priority = getPlacedAssetPriority(placed, asset, room);
      return [
        {
          name: asset.name,
          category: asset.category,
          priority,
          quantity: placed.quantity,
          unitCostCents: asset.unitCostCents,
          extendedCostCents: asset.unitCostCents * placed.quantity,
        },
      ];
    });

    const services: PlanReportRoomService[] = (room.services ?? []).flatMap(
      (placed) => {
        const service = lookups.serviceMap.get(placed.serviceId);
        if (!service) {
          return [];
        }
        return [
          {
            name: service.name,
            department: service.department,
            category: service.category,
            unit: service.unit,
            priceStatus: service.priceStatus,
            chargeAmountEgp: service.chargeAmountEgp,
            durationMinutes: service.durationMinutes,
          },
        ];
      },
    );

    const areaAssessment = template
      ? getRoomAreaAssessment(
          room.areaSqm,
          template,
          bedCount,
          bedClass?.unitLabel ?? "bed",
        )
      : null;

    return {
      id: room.id,
      name: room.name,
      templateId: room.templateId,
      templateName,
      category,
      floorId,
      floorName,
      level,
      areaSqm: room.areaSqm,
      bedCount,
      bedClassId,
      bedClassName: bedClass?.name ?? null,
      studentSeats,
      bathroomType,
      accessible,
      accessibleBathroom,
      oxygenTankVolumeL: room.oxygenTankVolumeL ?? null,
      staffingDepartmentName,
      areaAssessment,
      design: designByRoom.get(room.id) ?? null,
      egyCode: egyCodeByRoom.get(room.id) ?? null,
      ipc: ipcByRoom.get(room.id) ?? null,
      assets,
      services,
    };
  });

  const reportsByFloor = new Map<string, PlanReportRoom[]>();
  for (const room of reportRooms) {
    const list = reportsByFloor.get(room.floorId);
    if (list) {
      list.push(room);
    } else {
      reportsByFloor.set(room.floorId, [room]);
    }
  }

  const floors: PlanReportFloor[] = sortedFloors.map((floor) => {
    const rooms = reportsByFloor.get(floor.id) ?? [];
    return {
      id: floor.id,
      name: floor.name,
      level: floor.level,
      kind: floor.kind,
      grossAreaSqm: floor.grossAreaSqm,
      parkingSpaces: floor.parkingSpaces ?? null,
      nonRoomAreas: (floor.nonRoomAreas ?? []).map((line) => ({
        label: line.label,
        areaSqm: line.areaSqm,
      })),
      roomCount: rooms.length,
      netRoomAreaSqm: rooms.reduce((total, room) => total + room.areaSqm, 0),
      rooms: [...rooms].sort((a, b) => a.name.localeCompare(b.name)),
    };
  });

  const orphanRooms = reportRooms.filter(
    (room) => !sortedFloors.some((floor) => floor.id === room.floorId),
  );
  if (orphanRooms.length > 0) {
    floors.push({
      id: "__unassigned",
      name: "Unassigned floor",
      level: 0,
      kind: "ground",
      grossAreaSqm: 0,
      parkingSpaces: null,
      nonRoomAreas: [],
      roomCount: orphanRooms.length,
      netRoomAreaSqm: orphanRooms.reduce(
        (total, room) => total + room.areaSqm,
        0,
      ),
      rooms: orphanRooms,
    });
  }

  const nodeText = new Map(building.actionFlow.nodes.map((node) => [node.id, node.text]));
  const actionNodes: PlanReportActionNode[] = [...building.actionFlow.nodes]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((node) => ({
      id: node.id,
      kind: node.kind,
      kindLabel: ACTION_NODE_KIND_LABELS[node.kind],
      text: node.text,
      x: node.x,
      y: node.y,
    }));
  const actionEdges: PlanReportActionEdge[] = building.actionFlow.edges.map(
    (edge) => ({
      id: edge.id,
      fromText: nodeText.get(edge.from) ?? "Unknown step",
      toText: nodeText.get(edge.to) ?? "Unknown step",
      label: edge.label ?? null,
    }),
  );

  return {
    reportTitle: building.name,
    generatedAt: generatedAt.toISOString(),
    vertical: catalog.vertical,
    building,
    summary,
    site,
    floors,
    rooms: reportRooms,
    billOfMaterials,
    serviceSchedule,
    serviceSummary,
    staffing,
    accessibility,
    universityCoverage,
    designRequirements,
    egyCode,
    infectionControl,
    actionFlow: { nodes: actionNodes, edges: actionEdges },
  };
}
