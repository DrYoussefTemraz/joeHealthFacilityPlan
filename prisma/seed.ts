import { PrismaClient } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  CAPABILITY_DEFINITIONS,
  DEFAULT_ROLE_CAPABILITIES,
  MANAGED_ROLES,
} from "../src/lib/auth/permissions";
import { facilityFixtures } from "../src/lib/fixtures/facilities";
import { STARTER_FAQ_ITEMS } from "../src/lib/planning-faq";
import {
  hotelPlannerCatalog,
  plannerCatalog,
  universityPlannerCatalog,
} from "../src/lib/planner-data";
import { assertValidAccessibilityCatalog } from "../src/lib/planner/accessibility";
import { assertValidUniversityCatalog } from "../src/lib/planner/university";
import {
  BED_AREA_RULES,
  assertValidBedAreaRules,
} from "../src/lib/planner-data/bed-area-rules";
import { assertValidRoomBedLimits } from "../src/lib/planner/bed-limits";
import {
  assertValidBedClassCatalog,
  BED_CLASS_ROOM_MAP,
} from "../src/lib/planner-data/bed-classes";
import { ROOM_TEMPLATE_DEFAULT_SERVICE_DEPARTMENT } from "../src/lib/planner-data/service-room-map";
import {
  assertValidStaffingCatalog,
  ROOM_STAFFING_DEPARTMENT,
} from "../src/lib/staffing-data";
import {
  INFECTION_CONTROL_CATEGORY_MAX_MEASURES,
  INFECTION_CONTROL_CATEGORY_MIN_MEASURES,
  INFECTION_CONTROL_HIGH_RISK_MAX_OVERRIDES,
  INFECTION_CONTROL_HIGH_RISK_MIN_MEASURES,
  INFECTION_CONTROL_MIN_DOMAINS,
  INFECTION_CONTROL_MIN_MEASURES,
  INFECTION_CONTROL_OTHER_MAX_OVERRIDES,
  isHighRiskRoom,
} from "../src/lib/planner/infection-control";
import type {
  AssetTemplate,
  PlannerCatalog,
} from "../src/lib/types";

const prisma = new PrismaClient();

type PriceMetadata = {
  unitCostCents: number;
  priceConfidence: string;
  priceSourceType: string | null;
  priceSourceTitle: string | null;
  priceSourcePublisher: string | null;
  priceSourceUrl: string | null;
  priceCheckedAt: Date | null;
  priceBasis: string | null;
};

function parseCsv(text: string): Record<string, string>[] {
  const input = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];

    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmptyRows = rows.filter((cells) =>
    cells.some((cell) => cell.trim().length > 0),
  );
  const [header, ...dataRows] = nonEmptyRows;
  if (!header) {
    return [];
  }

  return dataRows.map((cells) => {
    const record: Record<string, string> = {};
    header.forEach((column, columnIndex) => {
      record[column] = cells[columnIndex] ?? "";
    });
    return record;
  });
}

function requireColumns(
  rows: Record<string, string>[],
  label: string,
  required: string[],
) {
  const first = rows[0];
  if (!first) {
    throw new Error(`${label} is empty`);
  }

  for (const column of required) {
    if (!(column in first)) {
      throw new Error(`${label} is missing the "${column}" column`);
    }
  }
}

function loadPriceOverlay(assetTemplates: AssetTemplate[]) {
  const dataDir = resolve(process.cwd(), "prisma/data");
  const pricedRows = parseCsv(
    readFileSync(resolve(dataDir, "catalog-assets-priced.csv"), "utf8"),
  );
  const sourceRows = parseCsv(
    readFileSync(resolve(dataDir, "catalog-assets-sources.csv"), "utf8"),
  );

  requireColumns(pricedRows, "catalog-assets-priced.csv", [
    "id",
    "unit_cost_usd",
  ]);
  requireColumns(sourceRows, "catalog-assets-sources.csv", [
    "id",
    "unit_cost_usd_low",
    "unit_cost_usd_expected",
    "unit_cost_usd_high",
    "fx_rate",
    "cost_basis",
    "confidence",
    "source_type",
    "source_title",
    "source_publisher",
    "source_date",
    "source_url",
  ]);

  const pricedById = new Map<string, Record<string, string>>();
  for (const row of pricedRows) {
    if (!row.id) {
      throw new Error("catalog-assets-priced.csv contains a row without an id");
    }
    if (pricedById.has(row.id)) {
      throw new Error(`Duplicate priced row for asset "${row.id}"`);
    }
    pricedById.set(row.id, row);
  }

  const sourcesById = new Map<string, Record<string, string>>();
  for (const row of sourceRows) {
    if (!row.id) {
      throw new Error("catalog-assets-sources.csv contains a row without an id");
    }
    if (sourcesById.has(row.id)) {
      throw new Error(`Duplicate source row for asset "${row.id}"`);
    }
    sourcesById.set(row.id, row);
  }

  const assetIds = new Set(assetTemplates.map((asset) => asset.id));
  if (pricedById.size !== assetIds.size) {
    throw new Error(
      `Priced rows (${pricedById.size}) do not match catalog assets (${assetIds.size})`,
    );
  }
  if (sourcesById.size !== assetIds.size) {
    throw new Error(
      `Source rows (${sourcesById.size}) do not match catalog assets (${assetIds.size})`,
    );
  }

  const allowedConfidence = new Set(["low", "medium", "high"]);
  const overlay = new Map<string, PriceMetadata>();

  for (const asset of assetTemplates) {
    const priced = pricedById.get(asset.id);
    const source = sourcesById.get(asset.id);

    if (!priced) {
      throw new Error(`Missing priced row for asset "${asset.id}"`);
    }
    if (!source) {
      throw new Error(`Missing source row for asset "${asset.id}"`);
    }

    const usd = Number(priced.unit_cost_usd);
    const low = Number(source.unit_cost_usd_low);
    const expected = Number(source.unit_cost_usd_expected);
    const high = Number(source.unit_cost_usd_high);
    const fxRate = Number(source.fx_rate);
    const egpExpected = Number(source.unit_cost_egp_expected);

    if (!Number.isFinite(usd) || usd <= 0) {
      throw new Error(`Invalid USD price for asset "${asset.id}"`);
    }
    if (!Number.isFinite(low) || !Number.isFinite(high) || !Number.isFinite(expected)) {
      throw new Error(`Invalid USD range for asset "${asset.id}"`);
    }
    if (!(low <= expected && expected <= high)) {
      throw new Error(`USD range is out of order for asset "${asset.id}"`);
    }
    if (Math.abs(usd - expected) > 0.01) {
      throw new Error(
        `Priced USD does not match source expected USD for asset "${asset.id}"`,
      );
    }
    if (!(fxRate > 0) || !Number.isFinite(egpExpected)) {
      throw new Error(`Invalid FX/EGP data for asset "${asset.id}"`);
    }
    if (Math.abs(expected - egpExpected / fxRate) > 0.02) {
      throw new Error(
        `EGP/USD conversion does not match for asset "${asset.id}"`,
      );
    }

    const unitCostCents = Math.round(usd * 100);
    if (
      !Number.isSafeInteger(unitCostCents) ||
      unitCostCents > 2_147_483_647
    ) {
      throw new Error(`USD price exceeds the Int column for asset "${asset.id}"`);
    }

    const confidence = source.confidence.trim();
    if (!allowedConfidence.has(confidence)) {
      throw new Error(
        `Invalid confidence "${confidence}" for asset "${asset.id}"`,
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(source.source_date)) {
      throw new Error(`Invalid source date for asset "${asset.id}"`);
    }
    const checkedAt = new Date(`${source.source_date}T00:00:00.000Z`);
    if (Number.isNaN(checkedAt.getTime())) {
      throw new Error(`Invalid source date for asset "${asset.id}"`);
    }

    const sourceUrl = source.source_url.trim();
    overlay.set(asset.id, {
      unitCostCents,
      priceConfidence: confidence,
      priceSourceType: source.source_type.trim() || null,
      priceSourceTitle: source.source_title.trim() || null,
      priceSourcePublisher: source.source_publisher.trim() || null,
      priceSourceUrl:
        !sourceUrl || sourceUrl.toLowerCase() === "none" ? null : sourceUrl,
      priceCheckedAt: checkedAt,
      priceBasis: source.cost_basis.trim() || null,
    });
  }

  return overlay;
}

// ---------------------------------------------------------------------------
// iHFG room design requirements
// ---------------------------------------------------------------------------

const DESIGN_REQUIREMENT_COLUMNS = [
  "requirement_id",
  "requirement_key",
  "vertical",
  "scope",
  "scope_id",
  "room_category",
  "room_name",
  "section",
  "title",
  "requirement",
  "level",
  "priority",
  "stage",
  "applies_to",
  "quantity",
  "unit",
  "notes",
  "confidence",
  "is_key",
  "sort_order",
  "primary_source_id",
];

const DESIGN_SOURCE_COLUMNS = [
  "requirement_id",
  "source_id",
  "role",
  "source_title",
  "publisher",
  "year",
  "url",
  "region",
  "guidance_type",
  "section_or_quote",
  "verified_on",
  "verification_note",
];

const DESIGN_ROOM_MAP_COLUMNS = [
  "room_template_id",
  "ihfg_code",
  "ihfg_name",
  "ihfg_url",
  "match_type",
  "minimum_area_sqm",
  "area_confidence",
  "notes",
];

const DESIGN_SCOPES = new Set(["general", "category", "room"]);
const DESIGN_SECTIONS = new Set([
  "room-primary-information",
  "fabric-finishes",
  "furniture-fittings",
  "fixtures-equipment",
  "building-services",
]);
const DESIGN_LEVELS = new Set(["mandatory", "recommended", "optional"]);
const DESIGN_PRIORITIES = new Set([
  "critical",
  "priority-1",
  "priority-2",
]);
const DESIGN_STAGES = new Set([
  "design",
  "construction",
  "commissioning",
  "operations",
  "all",
]);
const DESIGN_APPLIES_TO = new Set([
  "patient",
  "staff",
  "visitor",
  "environment",
]);
const DESIGN_CONFIDENCES = new Set(["high", "medium", "low"]);
const DESIGN_MATCH_TYPES = new Set(["exact", "nearest", "unmapped"]);
const DESIGN_GUIDANCE_TYPES = new Set([
  "guideline",
  "regulation",
  "standard",
]);
const DESIGN_SOURCE_ROLES = new Set(["primary", "supporting"]);
const DESIGN_MIN_GENERAL_REQUIREMENTS = 8;

type DesignRequirementSourceInput = {
  sourceId: string;
  role: string;
  sourceTitle: string;
  publisher: string;
  year: number;
  url: string | null;
  region: string | null;
  guidanceType: string;
  sectionOrQuote: string | null;
  verifiedOn: Date;
  verificationNote: string | null;
};

type DesignRequirementInput = {
  requirementId: string;
  requirementKey: string;
  vertical: string;
  scope: string;
  scopeId: string;
  roomCategory: string;
  roomName: string | null;
  section: string;
  title: string;
  requirement: string;
  level: string;
  priority: string;
  stage: string;
  appliesTo: string[];
  quantity: string | null;
  unit: string | null;
  notes: string | null;
  confidence: string;
  isKey: boolean;
  lastVerifiedAt: Date;
  primarySourceId: string;
  sortOrder: number;
  sources: DesignRequirementSourceInput[];
};

type IhfgRoomMapInput = {
  ihfgCode: string | null;
  ihfgName: string | null;
  ihfgUrl: string | null;
  matchType: string;
  minimumAreaSqm: number;
  areaConfidence: string;
};

function resolveDesignRequirementRows(
  general: DesignRequirementInput[],
  category: DesignRequirementInput[],
  room: DesignRequirementInput[],
) {
  const byKey = new Map<string, DesignRequirementInput>();
  for (const requirement of general) {
    byKey.set(requirement.requirementKey, requirement);
  }
  for (const requirement of category) {
    byKey.set(requirement.requirementKey, requirement);
  }
  for (const requirement of room) {
    byKey.set(requirement.requirementKey, requirement);
  }
  return Array.from(byKey.values());
}

function loadIhfgRoomMap(catalog: PlannerCatalog) {
  const dataDir = resolve(process.cwd(), "prisma/data");
  const rows = parseCsv(
    readFileSync(resolve(dataDir, "ihfg-room-map.csv"), "utf8"),
  );
  requireColumns(rows, "ihfg-room-map.csv", DESIGN_ROOM_MAP_COLUMNS);

  const roomById = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );
  const overlay = new Map<string, IhfgRoomMapInput>();
  for (const [index, row] of rows.entries()) {
    const rowLabel = `iHFG room map row ${index + 2}`;
    const roomTemplateId = requiredCsvValue(
      row.room_template_id,
      "room_template_id",
      rowLabel,
    );
    const room = roomById.get(roomTemplateId);
    if (!room) {
      throw new Error(
        `iHFG room map references unknown room template "${roomTemplateId}"`,
      );
    }
    if (overlay.has(roomTemplateId)) {
      throw new Error(`Duplicate iHFG room map row for "${roomTemplateId}"`);
    }

    const matchType = requiredCsvValue(row.match_type, "match_type", rowLabel);
    if (!DESIGN_MATCH_TYPES.has(matchType)) {
      throw new Error(
        `Room map "${roomTemplateId}" has invalid match_type "${matchType}"`,
      );
    }
    const areaConfidence = requiredCsvValue(
      row.area_confidence,
      "area_confidence",
      rowLabel,
    );
    if (!DESIGN_CONFIDENCES.has(areaConfidence)) {
      throw new Error(
        `Room map "${roomTemplateId}" has invalid area_confidence "${areaConfidence}"`,
      );
    }
    const minimumAreaSqm = Number(
      requiredCsvValue(row.minimum_area_sqm, "minimum_area_sqm", rowLabel),
    );
    if (
      !Number.isFinite(minimumAreaSqm) ||
      minimumAreaSqm <= 0 ||
      minimumAreaSqm > 2000
    ) {
      throw new Error(
        `Room map "${roomTemplateId}" has invalid minimum_area_sqm`,
      );
    }
    const ihfgCode = optionalCsvValue(row.ihfg_code);
    const ihfgName = optionalCsvValue(row.ihfg_name);
    const ihfgUrl = optionalCsvValue(row.ihfg_url);
    if (matchType === "unmapped") {
      if (ihfgCode || ihfgName || ihfgUrl) {
        throw new Error(
          `Unmapped room "${roomTemplateId}" must leave the iHFG identity blank`,
        );
      }
    } else if (!ihfgCode || !ihfgUrl) {
      throw new Error(
        `Mapped room "${roomTemplateId}" must have an iHFG code and URL`,
      );
    }
    if (ihfgUrl && !/^https?:\/\//.test(ihfgUrl)) {
      throw new Error(
        `Room map "${roomTemplateId}" has invalid iHFG URL "${ihfgUrl}"`,
      );
    }
    if (minimumAreaSqm > room.defaultAreaSqm + 0.001) {
      console.info(
        `Raising the seeded recommended area for "${roomTemplateId}" from ${room.defaultAreaSqm} m² to the iHFG minimum of ${minimumAreaSqm} m²`,
      );
    }

    overlay.set(roomTemplateId, {
      ihfgCode,
      ihfgName,
      ihfgUrl,
      matchType,
      minimumAreaSqm,
      areaConfidence,
    });
  }

  for (const room of catalog.roomTemplates) {
    if (!overlay.has(room.id)) {
      throw new Error(`Missing iHFG room map row for "${room.id}"`);
    }
  }
  return overlay;
}

function loadDesignRequirements(catalog: PlannerCatalog) {
  const dataDir = resolve(process.cwd(), "prisma/data");
  const requirementRows = parseCsv(
    readFileSync(
      resolve(dataDir, "catalog-design-requirements.csv"),
      "utf8",
    ),
  );
  const sourceRows = parseCsv(
    readFileSync(
      resolve(dataDir, "catalog-design-requirement-sources.csv"),
      "utf8",
    ),
  );

  requireColumns(
    requirementRows,
    "catalog-design-requirements.csv",
    DESIGN_REQUIREMENT_COLUMNS,
  );
  requireColumns(
    sourceRows,
    "catalog-design-requirement-sources.csv",
    DESIGN_SOURCE_COLUMNS,
  );

  const roomById = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );
  const categorySlugs = new Set<string>(
    catalog.roomTemplates.map((room) => room.category),
  );
  const requirementById = new Map<string, DesignRequirementInput>();
  const businessKeys = new Set<string>();

  for (const [index, row] of requirementRows.entries()) {
    const rowLabel = `design requirement row ${index + 2}`;
    const requirementId = requiredCsvValue(
      row.requirement_id,
      "requirement_id",
      rowLabel,
    );
    if (!/^dr-[a-z0-9-]+$/.test(requirementId)) {
      throw new Error(
        `requirement_id "${requirementId}" is not a kebab-case design id`,
      );
    }
    if (requirementById.has(requirementId)) {
      throw new Error(`Duplicate requirement_id "${requirementId}"`);
    }

    const vertical = requiredCsvValue(row.vertical, "vertical", requirementId);
    if (vertical !== catalog.vertical) {
      throw new Error(
        `Design requirement "${requirementId}" uses vertical "${vertical}" but the seed catalog is "${catalog.vertical}"`,
      );
    }

    const scope = requiredCsvValue(row.scope, "scope", requirementId);
    if (!DESIGN_SCOPES.has(scope)) {
      throw new Error(
        `Design requirement "${requirementId}" has invalid scope "${scope}"`,
      );
    }
    const scopeId = requiredCsvValue(row.scope_id, "scope_id", requirementId);
    const roomCategory = row.room_category.trim();

    let roomName: string | null = null;
    if (scope === "general") {
      if (scopeId !== "all") {
        throw new Error(
          `General design requirement "${requirementId}" must use scope_id "all"`,
        );
      }
      if (roomCategory.length > 0 || row.room_name.trim().length > 0) {
        throw new Error(
          `General design requirement "${requirementId}" must leave room fields blank`,
        );
      }
    } else if (scope === "category") {
      if (!categorySlugs.has(scopeId)) {
        throw new Error(
          `Design requirement "${requirementId}" has unknown category scope_id "${scopeId}"`,
        );
      }
      if (roomCategory !== scopeId) {
        throw new Error(
          `Design requirement "${requirementId}" scope_id "${scopeId}" does not match room_category "${roomCategory}"`,
        );
      }
      if (row.room_name.trim().length > 0) {
        throw new Error(
          `Category design requirement "${requirementId}" must leave room_name blank`,
        );
      }
    } else {
      const room = roomById.get(scopeId);
      if (!room) {
        throw new Error(
          `Design requirement "${requirementId}" has unknown room scope_id "${scopeId}"`,
        );
      }
      if (!categorySlugs.has(roomCategory)) {
        throw new Error(
          `Design requirement "${requirementId}" has unknown room_category "${roomCategory}"`,
        );
      }
      if (room.category !== roomCategory) {
        throw new Error(
          `Design requirement "${requirementId}" room_category "${roomCategory}" does not match room "${scopeId}" (${room.category})`,
        );
      }
      roomName = requiredCsvValue(row.room_name, "room_name", requirementId);
      if (roomName !== room.name) {
        throw new Error(
          `Design requirement "${requirementId}" room_name "${roomName}" does not match room "${scopeId}" (${room.name})`,
        );
      }
    }

    const requirementKey = requiredCsvValue(
      row.requirement_key,
      "requirement_key",
      requirementId,
    );
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requirementKey)) {
      throw new Error(
        `Design requirement "${requirementId}" requirement_key "${requirementKey}" is not kebab-case`,
      );
    }
    const businessKey = `${scopeId}|${requirementKey}`;
    if (businessKeys.has(businessKey)) {
      throw new Error(`Duplicate (scope_id, requirement_key): ${businessKey}`);
    }
    businessKeys.add(businessKey);

    const section = requiredCsvValue(row.section, "section", requirementId);
    if (!DESIGN_SECTIONS.has(section)) {
      throw new Error(
        `Design requirement "${requirementId}" has invalid section "${section}"`,
      );
    }
    const level = requiredCsvValue(row.level, "level", requirementId);
    if (!DESIGN_LEVELS.has(level)) {
      throw new Error(
        `Design requirement "${requirementId}" has invalid level "${level}"`,
      );
    }
    const priority = requiredCsvValue(
      row.priority,
      "priority",
      requirementId,
    );
    if (!DESIGN_PRIORITIES.has(priority)) {
      throw new Error(
        `Design requirement "${requirementId}" has invalid priority "${priority}"`,
      );
    }
    const expectedPriority =
      level === "mandatory"
        ? "critical"
        : level === "recommended"
          ? "priority-1"
          : "priority-2";
    if (priority !== expectedPriority) {
      throw new Error(
        `Design requirement "${requirementId}" priority "${priority}" does not match its ${level} level`,
      );
    }

    const stage = requiredCsvValue(row.stage, "stage", requirementId);
    if (!DESIGN_STAGES.has(stage)) {
      throw new Error(
        `Design requirement "${requirementId}" has invalid stage "${stage}"`,
      );
    }
    const confidence = requiredCsvValue(
      row.confidence,
      "confidence",
      requirementId,
    );
    if (!DESIGN_CONFIDENCES.has(confidence)) {
      throw new Error(
        `Design requirement "${requirementId}" has invalid confidence "${confidence}"`,
      );
    }
    const isKeyRaw = requiredCsvValue(row.is_key, "is_key", requirementId);
    if (isKeyRaw !== "true" && isKeyRaw !== "false") {
      throw new Error(
        `Design requirement "${requirementId}" has invalid is_key "${isKeyRaw}"`,
      );
    }
    const sortOrderRaw = requiredCsvValue(
      row.sort_order,
      "sort_order",
      requirementId,
    );
    const sortOrder = Number(sortOrderRaw);
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new Error(
        `Design requirement "${requirementId}" has invalid sort_order`,
      );
    }

    requirementById.set(requirementId, {
      requirementId,
      requirementKey,
      vertical,
      scope,
      scopeId,
      roomCategory,
      roomName,
      section,
      title: requiredCsvValue(row.title, "title", requirementId),
      requirement: requiredCsvValue(
        row.requirement,
        "requirement",
        requirementId,
      ),
      level,
      priority,
      stage,
      appliesTo: parseCsvList(
        row.applies_to,
        DESIGN_APPLIES_TO,
        "applies_to",
        requirementId,
      ),
      quantity: optionalCsvValue(row.quantity),
      unit: optionalCsvValue(row.unit),
      notes: optionalCsvValue(row.notes),
      confidence,
      isKey: isKeyRaw === "true",
      lastVerifiedAt: new Date("1970-01-01T00:00:00.000Z"),
      primarySourceId: requiredCsvValue(
        row.primary_source_id,
        "primary_source_id",
        requirementId,
      ),
      sortOrder,
      sources: [],
    });
  }

  const sourceKeys = new Set<string>();
  for (const [index, row] of sourceRows.entries()) {
    const rowLabel = `design source row ${index + 2}`;
    const requirementId = requiredCsvValue(
      row.requirement_id,
      "requirement_id",
      rowLabel,
    );
    const requirement = requirementById.get(requirementId);
    if (!requirement) {
      throw new Error(
        `Design source row references unknown requirement_id "${requirementId}"`,
      );
    }
    const sourceId = requiredCsvValue(row.source_id, "source_id", rowLabel);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sourceId)) {
      throw new Error(`source_id "${sourceId}" is not kebab-case`);
    }
    const role = requiredCsvValue(row.role, "role", rowLabel);
    if (!DESIGN_SOURCE_ROLES.has(role)) {
      throw new Error(
        `Design source "${sourceId}" for "${requirementId}" has invalid role "${role}"`,
      );
    }
    const sourceKey = `${requirementId}|${sourceId}|${role}`;
    if (sourceKeys.has(sourceKey)) {
      throw new Error(`Duplicate design source row: ${sourceKey}`);
    }
    sourceKeys.add(sourceKey);

    const guidanceType =
      optionalCsvValue(row.guidance_type) ?? "guideline";
    if (!DESIGN_GUIDANCE_TYPES.has(guidanceType)) {
      throw new Error(
        `Design source "${sourceId}" has invalid guidance_type "${guidanceType}"`,
      );
    }
    const yearRaw = requiredCsvValue(
      row.year,
      "year",
      `${sourceId} / ${requirementId}`,
    );
    const year = Number(yearRaw);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      throw new Error(
        `Design source "${sourceId}" has invalid year "${yearRaw}"`,
      );
    }
    const url = optionalCsvValue(row.url);
    if (url && !/^https?:\/\//.test(url)) {
      throw new Error(`Design source "${sourceId}" has invalid url "${url}"`);
    }

    requirement.sources.push({
      sourceId,
      role,
      sourceTitle: requiredCsvValue(
        row.source_title,
        "source_title",
        `${sourceId} / ${requirementId}`,
      ),
      publisher: requiredCsvValue(
        row.publisher,
        "publisher",
        `${sourceId} / ${requirementId}`,
      ),
      year,
      url,
      region: optionalCsvValue(row.region),
      guidanceType,
      sectionOrQuote: optionalCsvValue(row.section_or_quote),
      verifiedOn: parseCsvDate(
        row.verified_on,
        "verified_on",
        `${sourceId} / ${requirementId}`,
      ),
      verificationNote: optionalCsvValue(row.verification_note),
    });
  }

  for (const requirement of requirementById.values()) {
    const primarySources = requirement.sources.filter(
      (source) => source.role === "primary",
    );
    if (primarySources.length !== 1) {
      throw new Error(
        `Design requirement "${requirement.requirementId}" must have exactly one primary source; found ${primarySources.length}`,
      );
    }
    if (primarySources[0].sourceId !== requirement.primarySourceId) {
      throw new Error(
        `Design requirement "${requirement.requirementId}" primary_source_id "${requirement.primarySourceId}" does not match the primary source row "${primarySources[0].sourceId}"`,
      );
    }
    requirement.lastVerifiedAt = primarySources[0].verifiedOn;
    requirement.sources.sort((a, b) =>
      a.role === b.role
        ? a.sourceId.localeCompare(b.sourceId)
        : a.role === "primary"
          ? -1
          : 1,
    );
  }

  const requirements = Array.from(requirementById.values());
  const general = requirements.filter(
    (requirement) => requirement.scope === "general",
  );
  if (general.length < DESIGN_MIN_GENERAL_REQUIREMENTS) {
    throw new Error(
      `Design requirements resolve ${general.length} general rows; expected at least ${DESIGN_MIN_GENERAL_REQUIREMENTS}`,
    );
  }

  const categoryBaselines = new Map<string, DesignRequirementInput[]>();
  for (const requirement of requirements) {
    if (requirement.scope !== "category") {
      continue;
    }
    const rows = categoryBaselines.get(requirement.scopeId) ?? [];
    rows.push(requirement);
    categoryBaselines.set(requirement.scopeId, rows);
  }

  for (const room of catalog.roomTemplates) {
    const overrides = requirements.filter(
      (requirement) =>
        requirement.scope === "room" && requirement.scopeId === room.id,
    );
    const resolved = resolveDesignRequirementRows(
      general,
      categoryBaselines.get(room.category) ?? [],
      overrides,
    );
    if (resolved.length < general.length) {
      throw new Error(
        `Room "${room.id}" resolves fewer design requirements than the general baseline`,
      );
    }
    if (overrides.some((requirement) => !requirement.isKey)) {
      throw new Error(
        `Room "${room.id}" has a room-specific requirement that is not key`,
      );
    }
  }

  return { requirements };
}

// ---------------------------------------------------------------------------
// GAHAR-EgyCode room specifications (healthcare-only reference)
// ---------------------------------------------------------------------------

const EGY_CODE_ROOM_SPEC_COLUMNS = [
  "source_room_id",
  "room_template_id",
  "kind",
  "category",
  "name_en",
  "name_ar",
  "match_type",
  "code_min_area_sqm",
  "area_basis",
  "area_basis_type",
  "area_rate_sqm",
  "area_floor_sqm",
  "single_room_min_area_sqm",
  "double_room_min_area_sqm",
  "code_min_side_m",
  "patient_beds",
  "sanitary_requirements",
  "code_utilities",
  "code_equipment_furniture",
  "code_other_requirements",
  "code_specification",
  "code_clause",
  "code_page",
  "review_note",
  "sort_order",
];

const EGY_CODE_RULE_COLUMNS = [
  "id",
  "topic",
  "applies_to",
  "requirement",
  "code_clause",
  "code_page",
  "sort_order",
];

const EGY_CODE_FINISH_COLUMNS = [
  "id",
  "space_type",
  "floor_criteria",
  "wall_criteria",
  "ceiling_criteria",
  "code_clause",
  "code_page",
  "sort_order",
];

const EGY_CODE_MATCH_TYPES = new Set(["direct", "partial", "not-found", "new"]);
const EGY_CODE_AREA_BASIS_TYPES = new Set(["room", "bed", "other", "none"]);

function optionalCsvNumber(
  value: string | undefined,
  label: string,
  rowLabel: string,
  options: { integer?: boolean; max?: number; allowZero?: boolean } = {},
): number | null {
  const raw = optionalCsvValue(value);
  if (raw === null) {
    return null;
  }
  const parsed = Number(raw);
  if (
    !Number.isFinite(parsed) ||
    (options.allowZero ? parsed < 0 : parsed <= 0) ||
    parsed > (options.max ?? 5000) ||
    (options.integer && !Number.isInteger(parsed))
  ) {
    throw new Error(`${rowLabel} has invalid ${label} "${raw}"`);
  }
  return parsed;
}

function loadEgyCodeReference(catalog: PlannerCatalog) {
  const dataDir = resolve(process.cwd(), "prisma/data");
  const roomRows = parseCsv(
    readFileSync(resolve(dataDir, "gahar-egycode-room-specs.csv"), "utf8"),
  );
  const ruleRows = parseCsv(
    readFileSync(resolve(dataDir, "gahar-egycode-general-rules.csv"), "utf8"),
  );
  const finishRows = parseCsv(
    readFileSync(resolve(dataDir, "gahar-egycode-finishes.csv"), "utf8"),
  );

  requireColumns(
    roomRows,
    "gahar-egycode-room-specs.csv",
    EGY_CODE_ROOM_SPEC_COLUMNS,
  );
  requireColumns(
    ruleRows,
    "gahar-egycode-general-rules.csv",
    EGY_CODE_RULE_COLUMNS,
  );
  requireColumns(
    finishRows,
    "gahar-egycode-finishes.csv",
    EGY_CODE_FINISH_COLUMNS,
  );

  const templateById = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );
  const categories = new Set(
    catalog.roomTemplates.map((room) => room.category as string),
  );
  const seenAppRooms = new Set<string>();
  const specs: Prisma.EgyCodeRoomSpecCreateManyInput[] = [];

  for (const [index, row] of roomRows.entries()) {
    const rowLabel = `GAHAR-EgyCode room spec row ${index + 2}`;
    const id = requiredCsvValue(row.source_room_id, "source_room_id", rowLabel);
    const kind = requiredCsvValue(row.kind, "kind", rowLabel);
    if (kind !== "app-room" && kind !== "new-room") {
      throw new Error(`GAHAR-EgyCode "${id}" has invalid kind "${kind}"`);
    }
    const roomTemplateId = optionalCsvValue(row.room_template_id);
    if (kind === "app-room") {
      if (!roomTemplateId) {
        throw new Error(
          `GAHAR-EgyCode app-room "${id}" must reference a room template`,
        );
      }
      const template = templateById.get(roomTemplateId);
      if (!template) {
        throw new Error(
          `GAHAR-EgyCode room "${id}" references unknown room template "${roomTemplateId}"`,
        );
      }
      if (roomTemplateId !== id) {
        throw new Error(
          `GAHAR-EgyCode app-room "${id}" must use its template id as source id`,
        );
      }
      if (seenAppRooms.has(roomTemplateId)) {
        throw new Error(
          `Duplicate GAHAR-EgyCode row for room template "${roomTemplateId}"`,
        );
      }
      seenAppRooms.add(roomTemplateId);
    } else if (roomTemplateId) {
      throw new Error(
        `GAHAR-EgyCode new-room "${id}" must leave room_template_id blank`,
      );
    } else if (!/^NEW-\d{3}$/.test(id)) {
      throw new Error(
        `GAHAR-EgyCode new-room "${id}" is not a NEW-### identifier`,
      );
    }

    const category = requiredCsvValue(row.category, "category", rowLabel);
    if (!categories.has(category)) {
      throw new Error(
        `GAHAR-EgyCode "${id}" has unknown room category "${category}"`,
      );
    }
    if (kind === "app-room") {
      const template = templateById.get(roomTemplateId!)!;
      if (template.category !== category) {
        throw new Error(
          `GAHAR-EgyCode "${id}" category "${category}" does not match the room template category "${template.category}"`,
        );
      }
    }

    const matchType = requiredCsvValue(
      row.match_type,
      "match_type",
      rowLabel,
    );
    if (!EGY_CODE_MATCH_TYPES.has(matchType)) {
      throw new Error(`GAHAR-EgyCode "${id}" has invalid match_type "${matchType}"`);
    }
    if (kind === "new-room" && matchType !== "new") {
      throw new Error(`GAHAR-EgyCode new-room "${id}" must use match_type "new"`);
    }
    if (kind === "app-room" && matchType === "new") {
      throw new Error(`GAHAR-EgyCode app-room "${id}" cannot use match_type "new"`);
    }
    if (matchType === "not-found" && optionalCsvValue(row.code_clause)) {
      throw new Error(
        `GAHAR-EgyCode not-found room "${id}" must leave code_clause blank`,
      );
    }

    const areaBasisType = requiredCsvValue(
      row.area_basis_type,
      "area_basis_type",
      rowLabel,
    );
    if (!EGY_CODE_AREA_BASIS_TYPES.has(areaBasisType)) {
      throw new Error(
        `GAHAR-EgyCode "${id}" has invalid area_basis_type "${areaBasisType}"`,
      );
    }
    const codeMinAreaSqm = optionalCsvNumber(
      row.code_min_area_sqm,
      "code_min_area_sqm",
      rowLabel,
    );
    if (areaBasisType === "none" && codeMinAreaSqm !== null) {
      throw new Error(
        `GAHAR-EgyCode "${id}" has area_basis_type "none" but states an area`,
      );
    }
    if (areaBasisType !== "none" && codeMinAreaSqm === null) {
      throw new Error(
        `GAHAR-EgyCode "${id}" has area_basis_type "${areaBasisType}" without code_min_area_sqm`,
      );
    }
    const areaRateSqm = optionalCsvNumber(
      row.area_rate_sqm,
      "area_rate_sqm",
      rowLabel,
    );
    if (areaBasisType === "bed" && areaRateSqm === null) {
      throw new Error(
        `GAHAR-EgyCode "${id}" has area_basis_type "bed" without area_rate_sqm`,
      );
    }
    if (areaBasisType !== "bed" && areaRateSqm !== null) {
      throw new Error(
        `GAHAR-EgyCode "${id}" has area_rate_sqm outside a per-bed rule`,
      );
    }

    const sortOrder = Number(row.sort_order);
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new Error(`GAHAR-EgyCode "${id}" has invalid sort_order`);
    }

    specs.push({
      id,
      roomTemplateId: roomTemplateId ?? null,
      kind,
      category,
      nameEn: requiredCsvValue(row.name_en, "name_en", rowLabel),
      nameAr: row.name_ar.trim(),
      matchType,
      codeMinAreaSqm,
      areaBasis: optionalCsvValue(row.area_basis),
      areaBasisType,
      areaRateSqm,
      areaFloorSqm: optionalCsvNumber(
        row.area_floor_sqm,
        "area_floor_sqm",
        rowLabel,
      ),
      singleRoomMinAreaSqm: optionalCsvNumber(
        row.single_room_min_area_sqm,
        "single_room_min_area_sqm",
        rowLabel,
      ),
      doubleRoomMinAreaSqm: optionalCsvNumber(
        row.double_room_min_area_sqm,
        "double_room_min_area_sqm",
        rowLabel,
      ),
      codeMinSideM: optionalCsvNumber(
        row.code_min_side_m,
        "code_min_side_m",
        rowLabel,
        { max: 100 },
      ),
      patientBeds: optionalCsvNumber(
        row.patient_beds,
        "patient_beds",
        rowLabel,
        { integer: true, max: 200, allowZero: true },
      ),
      sanitaryRequirements: optionalCsvValue(row.sanitary_requirements),
      codeUtilities: optionalCsvValue(row.code_utilities),
      codeEquipmentFurniture: optionalCsvValue(row.code_equipment_furniture),
      codeOtherRequirements: optionalCsvValue(row.code_other_requirements),
      codeSpecification: optionalCsvValue(row.code_specification),
      codeClause: optionalCsvValue(row.code_clause),
      codePage: optionalCsvValue(row.code_page),
      reviewNote: optionalCsvValue(row.review_note),
      sortOrder,
    });
  }

  for (const room of catalog.roomTemplates) {
    if (!seenAppRooms.has(room.id)) {
      throw new Error(
        `Missing GAHAR-EgyCode room spec row for room template "${room.id}"`,
      );
    }
  }

  const generalRules: Prisma.EgyCodeGeneralRuleCreateManyInput[] = [];
  const seenRuleIds = new Set<string>();
  for (const [index, row] of ruleRows.entries()) {
    const rowLabel = `GAHAR-EgyCode general rule row ${index + 2}`;
    const id = requiredCsvValue(row.id, "id", rowLabel);
    if (!/^gahar-rule-\d+$/.test(id)) {
      throw new Error(`GAHAR-EgyCode rule "${id}" is not a kebab-case rule id`);
    }
    if (seenRuleIds.has(id)) {
      throw new Error(`Duplicate GAHAR-EgyCode general rule id "${id}"`);
    }
    seenRuleIds.add(id);
    const sortOrder = Number(row.sort_order);
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new Error(`GAHAR-EgyCode rule "${id}" has invalid sort_order`);
    }
    generalRules.push({
      id,
      topic: requiredCsvValue(row.topic, "topic", rowLabel),
      appliesTo: requiredCsvValue(row.applies_to, "applies_to", rowLabel),
      requirement: requiredCsvValue(row.requirement, "requirement", rowLabel),
      codeClause: optionalCsvValue(row.code_clause),
      codePage: optionalCsvValue(row.code_page),
      sortOrder,
    });
  }

  const finishes: Prisma.EgyCodeFinishCreateManyInput[] = [];
  const seenFinishIds = new Set<string>();
  for (const [index, row] of finishRows.entries()) {
    const rowLabel = `GAHAR-EgyCode finish row ${index + 2}`;
    const id = requiredCsvValue(row.id, "id", rowLabel);
    if (!/^gahar-finish-\d+-[a-z0-9-]+$/.test(id)) {
      throw new Error(`GAHAR-EgyCode finish "${id}" is not a kebab-case finish id`);
    }
    if (seenFinishIds.has(id)) {
      throw new Error(`Duplicate GAHAR-EgyCode finish id "${id}"`);
    }
    seenFinishIds.add(id);
    const sortOrder = Number(row.sort_order);
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new Error(`GAHAR-EgyCode finish "${id}" has invalid sort_order`);
    }
    const floorCriteria = optionalCsvValue(row.floor_criteria) ?? "";
    const wallCriteria = optionalCsvValue(row.wall_criteria) ?? "";
    const ceilingCriteria = optionalCsvValue(row.ceiling_criteria) ?? "";
    if (!floorCriteria && !wallCriteria && !ceilingCriteria) {
      throw new Error(
        `GAHAR-EgyCode finish "${id}" must state at least one finish criterion`,
      );
    }
    finishes.push({
      id,
      spaceType: requiredCsvValue(row.space_type, "space_type", rowLabel),
      floorCriteria,
      wallCriteria,
      ceilingCriteria,
      codeClause: optionalCsvValue(row.code_clause),
      codePage: optionalCsvValue(row.code_page),
      sortOrder,
    });
  }

  if (generalRules.length === 0) {
    throw new Error("GAHAR-EgyCode general rules CSV has no rows");
  }
  if (finishes.length === 0) {
    throw new Error("GAHAR-EgyCode finishes CSV has no rows");
  }

  return { specs, generalRules, finishes };
}

const IPC_MEASURE_COLUMNS = [
  "measure_id",
  "measure_key",
  "vertical",
  "scope",
  "scope_id",
  "room_category",
  "room_name",
  "domain",
  "title",
  "requirement",
  "precaution_type",
  "applies_to",
  "frequency",
  "quantity_per_room",
  "quantity_basis",
  "lifecycle_stage",
  "design_requirement",
  "operational_requirement",
  "verification",
  "notes",
  "confidence",
  "last_verified_at",
  "primary_source_id",
];

const IPC_SOURCE_COLUMNS = [
  "source_id",
  "measure_id",
  "role",
  "source_title",
  "publisher",
  "year",
  "url",
  "region",
  "guidance_type",
  "section_or_quote",
  "verified_on",
  "verification_note",
];

const IPC_SCOPES = new Set(["category", "room"]);
const IPC_DOMAINS = new Set([
  "hand-hygiene",
  "ppe",
  "isolation-precautions",
  "environmental-cleaning",
  "surfaces-furnishings",
  "ventilation-air",
  "water-safety",
  "waste-sharps",
  "traffic-flow-zoning",
  "sterilization-reprocessing",
  "construction-renovation",
  "outbreak-preparedness",
  "staff-training-signage",
]);
const IPC_REQUIREMENTS = new Set(["mandatory", "recommended", "conditional"]);
const IPC_PRECAUTIONS = new Set([
  "standard",
  "contact",
  "droplet",
  "airborne",
  "protective",
  "as-indicated",
]);
const IPC_APPLIES_TO = new Set([
  "patient",
  "staff",
  "visitor",
  "environment",
  "equipment",
]);
const IPC_LIFECYCLES = new Set([
  "design",
  "construction",
  "commissioning",
  "operations",
  "all",
]);
const IPC_CONFIDENCES = new Set(["high", "medium", "low"]);
const IPC_QUANTITY_BASES = new Set([
  "per-room",
  "per-bed",
  "per-staff-station",
  "per-10-sqm",
]);
const IPC_GUIDANCE_TYPES = new Set([
  "guideline",
  "regulation",
  "standard",
  "systematic-review",
  "technical-report",
]);
const IPC_SOURCE_ROLES = new Set(["primary", "supporting"]);
const IPC_FORBIDDEN_REQUIRED = /^(tbd|various|n\/a|na)$/i;

type InfectionControlSourceInput = {
  sourceId: string;
  role: string;
  sourceTitle: string;
  publisher: string;
  year: number;
  url: string | null;
  region: string | null;
  guidanceType: string;
  sectionOrQuote: string | null;
  verifiedOn: Date;
  verificationNote: string | null;
};

type InfectionControlMeasureInput = {
  measureId: string;
  measureKey: string;
  vertical: string;
  scope: string;
  scopeId: string;
  roomCategory: string;
  roomName: string | null;
  domain: string;
  title: string;
  requirement: string;
  precautionTypes: string[];
  appliesTo: string[];
  frequency: string | null;
  quantityPerRoom: number | null;
  quantityBasis: string | null;
  lifecycleStage: string;
  designRequirement: string | null;
  operationalRequirement: string | null;
  verification: string | null;
  notes: string | null;
  confidence: string;
  lastVerifiedAt: Date;
  primarySourceId: string;
  sortOrder: number;
  sources: InfectionControlSourceInput[];
};

function requiredCsvValue(value: string, label: string, rowLabel: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${label} is required for ${rowLabel}`);
  }
  if (IPC_FORBIDDEN_REQUIRED.test(trimmed)) {
    throw new Error(`${label} contains the placeholder "${trimmed}" for ${rowLabel}`);
  }
  return trimmed;
}

function optionalCsvValue(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

function parseCsvList(
  value: string,
  allowed: Set<string>,
  label: string,
  rowLabel: string,
) {
  const parts = value
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    throw new Error(`${label} is required for ${rowLabel}`);
  }
  for (const part of parts) {
    if (!allowed.has(part)) {
      throw new Error(`${label} has the invalid value "${part}" for ${rowLabel}`);
    }
  }
  return parts;
}

function parseCsvDate(value: string, label: string, rowLabel: string) {
  const trimmed = requiredCsvValue(value, label, rowLabel);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error(`${label} must be YYYY-MM-DD for ${rowLabel}`);
  }
  const date = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${label} is not a valid date for ${rowLabel}`);
  }
  return date;
}

function resolveInfectionControlRows(
  baseline: InfectionControlMeasureInput[],
  overrides: InfectionControlMeasureInput[],
) {
  const byKey = new Map(
    baseline.map((measure) => [measure.measureKey, measure]),
  );
  for (const measure of overrides) {
    byKey.set(measure.measureKey, measure);
  }
  return Array.from(byKey.values());
}

function loadInfectionControl(catalog: PlannerCatalog) {
  const dataDir = resolve(process.cwd(), "prisma/data");
  const measureRows = parseCsv(
    readFileSync(
      resolve(dataDir, "catalog-infection-control.csv"),
      "utf8",
    ),
  );
  const sourceRows = parseCsv(
    readFileSync(
      resolve(dataDir, "catalog-infection-control-sources.csv"),
      "utf8",
    ),
  );

  requireColumns(
    measureRows,
    "catalog-infection-control.csv",
    IPC_MEASURE_COLUMNS,
  );
  requireColumns(
    sourceRows,
    "catalog-infection-control-sources.csv",
    IPC_SOURCE_COLUMNS,
  );

  const roomById = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );
  const categorySlugs = new Set<string>(
    catalog.roomTemplates.map((room) => room.category),
  );
  const measureById = new Map<string, InfectionControlMeasureInput>();
  const businessKeys = new Set<string>();

  for (const [index, row] of measureRows.entries()) {
    const rowLabel = `measure row ${index + 2}`;
    const measureId = requiredCsvValue(
      row.measure_id,
      "measure_id",
      rowLabel,
    );
    if (!/^ipc-[a-z0-9-]+$/.test(measureId)) {
      throw new Error(`measure_id "${measureId}" is not a kebab-case IPC id`);
    }
    if (measureById.has(measureId)) {
      throw new Error(`Duplicate measure_id "${measureId}"`);
    }

    const vertical = requiredCsvValue(row.vertical, "vertical", measureId);
    if (vertical !== catalog.vertical) {
      throw new Error(
        `Measure "${measureId}" uses vertical "${vertical}" but the seed catalog is "${catalog.vertical}"`,
      );
    }

    const scope = requiredCsvValue(row.scope, "scope", measureId);
    if (!IPC_SCOPES.has(scope)) {
      throw new Error(`Measure "${measureId}" has invalid scope "${scope}"`);
    }
    const scopeId = requiredCsvValue(row.scope_id, "scope_id", measureId);
    const roomCategory = requiredCsvValue(
      row.room_category,
      "room_category",
      measureId,
    );
    if (!categorySlugs.has(roomCategory)) {
      throw new Error(
        `Measure "${measureId}" has unknown room_category "${roomCategory}"`,
      );
    }

    let roomName: string | null = null;
    if (scope === "category") {
      if (!categorySlugs.has(scopeId)) {
        throw new Error(
          `Measure "${measureId}" has unknown category scope_id "${scopeId}"`,
        );
      }
      if (scopeId !== roomCategory) {
        throw new Error(
          `Measure "${measureId}" scope_id "${scopeId}" does not match room_category "${roomCategory}"`,
        );
      }
      if (row.room_name.trim().length > 0) {
        throw new Error(
          `Category-scoped measure "${measureId}" must leave room_name blank`,
        );
      }
    } else {
      const room = roomById.get(scopeId);
      if (!room) {
        throw new Error(
          `Measure "${measureId}" has unknown room scope_id "${scopeId}"`,
        );
      }
      if (room.category !== roomCategory) {
        throw new Error(
          `Measure "${measureId}" room_category "${roomCategory}" does not match room "${scopeId}" (${room.category})`,
        );
      }
      roomName = requiredCsvValue(row.room_name, "room_name", measureId);
      if (roomName !== room.name) {
        throw new Error(
          `Measure "${measureId}" room_name "${roomName}" does not match room "${scopeId}" (${room.name})`,
        );
      }
    }

    const businessKey = `${scopeId}|${requiredCsvValue(
      row.measure_key,
      "measure_key",
      measureId,
    )}`;
    if (businessKeys.has(businessKey)) {
      throw new Error(`Duplicate (scope_id, measure_key): ${businessKey}`);
    }
    businessKeys.add(businessKey);

    const measureKey = requiredCsvValue(
      row.measure_key,
      "measure_key",
      measureId,
    );
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(measureKey)) {
      throw new Error(
        `Measure "${measureId}" measure_key "${measureKey}" is not kebab-case`,
      );
    }

    const domain = requiredCsvValue(row.domain, "domain", measureId);
    if (!IPC_DOMAINS.has(domain)) {
      throw new Error(`Measure "${measureId}" has invalid domain "${domain}"`);
    }

    const requirement = requiredCsvValue(
      row.requirement,
      "requirement",
      measureId,
    );
    if (!IPC_REQUIREMENTS.has(requirement)) {
      throw new Error(
        `Measure "${measureId}" has invalid requirement "${requirement}"`,
      );
    }

    const lifecycleStage = requiredCsvValue(
      row.lifecycle_stage,
      "lifecycle_stage",
      measureId,
    );
    if (!IPC_LIFECYCLES.has(lifecycleStage)) {
      throw new Error(
        `Measure "${measureId}" has invalid lifecycle_stage "${lifecycleStage}"`,
      );
    }

    const confidence = requiredCsvValue(
      row.confidence,
      "confidence",
      measureId,
    );
    if (!IPC_CONFIDENCES.has(confidence)) {
      throw new Error(
        `Measure "${measureId}" has invalid confidence "${confidence}"`,
      );
    }

    const quantityRaw = row.quantity_per_room.trim();
    let quantityPerRoom: number | null = null;
    if (quantityRaw.length > 0) {
      const parsed = Number(quantityRaw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        throw new Error(
          `Measure "${measureId}" has invalid quantity_per_room "${quantityRaw}"`,
        );
      }
      quantityPerRoom = parsed;
    }

    const quantityBasis = optionalCsvValue(row.quantity_basis);
    if (quantityPerRoom !== null && !quantityBasis) {
      throw new Error(
        `Measure "${measureId}" has a quantity but no quantity_basis`,
      );
    }
    if (quantityPerRoom === null && quantityBasis !== null) {
      throw new Error(
        `Measure "${measureId}" has a quantity_basis but no quantity`,
      );
    }
    if (quantityBasis && !IPC_QUANTITY_BASES.has(quantityBasis)) {
      throw new Error(
        `Measure "${measureId}" has invalid quantity_basis "${quantityBasis}"`,
      );
    }

    const designRequirement = requiredCsvValue(
      row.design_requirement,
      "design_requirement",
      measureId,
    );
    const operationalRequirement = requiredCsvValue(
      row.operational_requirement,
      "operational_requirement",
      measureId,
    );
    const verification = requiredCsvValue(
      row.verification,
      "verification",
      measureId,
    );

    measureById.set(measureId, {
      measureId,
      measureKey,
      vertical,
      scope,
      scopeId,
      roomCategory,
      roomName,
      domain,
      title: requiredCsvValue(row.title, "title", measureId),
      requirement,
      precautionTypes: parseCsvList(
        row.precaution_type,
        IPC_PRECAUTIONS,
        "precaution_type",
        measureId,
      ),
      appliesTo: parseCsvList(
        row.applies_to,
        IPC_APPLIES_TO,
        "applies_to",
        measureId,
      ),
      frequency: optionalCsvValue(row.frequency),
      quantityPerRoom,
      quantityBasis,
      lifecycleStage,
      designRequirement,
      operationalRequirement,
      verification,
      notes: optionalCsvValue(row.notes),
      confidence,
      lastVerifiedAt: parseCsvDate(
        row.last_verified_at,
        "last_verified_at",
        measureId,
      ),
      primarySourceId: requiredCsvValue(
        row.primary_source_id,
        "primary_source_id",
        measureId,
      ),
      sortOrder: index,
      sources: [],
    });
  }

  const sourceKeys = new Set<string>();
  for (const [index, row] of sourceRows.entries()) {
    const rowLabel = `source row ${index + 2}`;
    const measureId = requiredCsvValue(
      row.measure_id,
      "measure_id",
      rowLabel,
    );
    const measure = measureById.get(measureId);
    if (!measure) {
      throw new Error(
        `Source row references unknown measure_id "${measureId}"`,
      );
    }

    const sourceId = requiredCsvValue(row.source_id, "source_id", rowLabel);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sourceId)) {
      throw new Error(`source_id "${sourceId}" is not kebab-case`);
    }
    const role = requiredCsvValue(row.role, "role", rowLabel);
    if (!IPC_SOURCE_ROLES.has(role)) {
      throw new Error(
        `Source "${sourceId}" for "${measureId}" has invalid role "${role}"`,
      );
    }

    const sourceKey = `${measureId}|${sourceId}|${role}`;
    if (sourceKeys.has(sourceKey)) {
      throw new Error(`Duplicate source row: ${sourceKey}`);
    }
    sourceKeys.add(sourceKey);

    const guidanceType = requiredCsvValue(
      row.guidance_type,
      "guidance_type",
      `${sourceId} / ${measureId}`,
    );
    if (!IPC_GUIDANCE_TYPES.has(guidanceType)) {
      throw new Error(
        `Source "${sourceId}" has invalid guidance_type "${guidanceType}"`,
      );
    }

    const yearRaw = requiredCsvValue(row.year, "year", `${sourceId} / ${measureId}`);
    const year = Number(yearRaw);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      throw new Error(
        `Source "${sourceId}" has invalid year "${yearRaw}"`,
      );
    }

    const url = optionalCsvValue(row.url);
    if (url && !/^https?:\/\//.test(url)) {
      throw new Error(`Source "${sourceId}" has invalid url "${url}"`);
    }

    measure.sources.push({
      sourceId,
      role,
      sourceTitle: requiredCsvValue(
        row.source_title,
        "source_title",
        `${sourceId} / ${measureId}`,
      ),
      publisher: requiredCsvValue(
        row.publisher,
        "publisher",
        `${sourceId} / ${measureId}`,
      ),
      year,
      url,
      region: optionalCsvValue(row.region),
      guidanceType,
      sectionOrQuote: optionalCsvValue(row.section_or_quote),
      verifiedOn: parseCsvDate(
        row.verified_on,
        "verified_on",
        `${sourceId} / ${measureId}`,
      ),
      verificationNote: optionalCsvValue(row.verification_note),
    });
  }

  for (const measure of measureById.values()) {
    const primarySources = measure.sources.filter(
      (source) => source.role === "primary",
    );
    if (primarySources.length !== 1) {
      throw new Error(
        `Measure "${measure.measureId}" must have exactly one primary source; found ${primarySources.length}`,
      );
    }
    if (primarySources[0].sourceId !== measure.primarySourceId) {
      throw new Error(
        `Measure "${measure.measureId}" primary_source_id "${measure.primarySourceId}" does not match the primary source row "${primarySources[0].sourceId}"`,
      );
    }
    if (measure.sources.length === 0) {
      throw new Error(`Measure "${measure.measureId}" has no source rows`);
    }
    measure.sources.sort((a, b) =>
      a.role === b.role
        ? a.sourceId.localeCompare(b.sourceId)
        : a.role === "primary"
          ? -1
          : 1,
    );
  }

  const measures = Array.from(measureById.values());
  const categoryBaselines = new Map<string, InfectionControlMeasureInput[]>();
  for (const measure of measures) {
    if (measure.scope !== "category") {
      continue;
    }
    const rows = categoryBaselines.get(measure.scopeId) ?? [];
    rows.push(measure);
    categoryBaselines.set(measure.scopeId, rows);
  }

  for (const category of categorySlugs) {
    const rows = categoryBaselines.get(category) ?? [];
    if (
      rows.length < INFECTION_CONTROL_CATEGORY_MIN_MEASURES ||
      rows.length > INFECTION_CONTROL_CATEGORY_MAX_MEASURES
    ) {
      throw new Error(
        `Category "${category}" has ${rows.length} baseline measures; expected ${INFECTION_CONTROL_CATEGORY_MIN_MEASURES}-${INFECTION_CONTROL_CATEGORY_MAX_MEASURES}`,
      );
    }
    if (
      new Set(rows.map((measure) => measure.domain)).size <
      INFECTION_CONTROL_MIN_DOMAINS
    ) {
      throw new Error(
        `Category "${category}" covers fewer than ${INFECTION_CONTROL_MIN_DOMAINS} IPC domains`,
      );
    }
  }

  for (const room of catalog.roomTemplates) {
    const baseline = categoryBaselines.get(room.category) ?? [];
    const overrides = measures.filter(
      (measure) =>
        measure.scope === "room" && measure.scopeId === room.id,
    );
    const resolved = resolveInfectionControlRows(baseline, overrides);
    const domainCount = new Set(
      resolved.map((measure) => measure.domain),
    ).size;
    if (resolved.length < INFECTION_CONTROL_MIN_MEASURES) {
      throw new Error(
        `Room "${room.id}" resolves ${resolved.length} IPC measures; expected at least ${INFECTION_CONTROL_MIN_MEASURES}`,
      );
    }
    if (domainCount < INFECTION_CONTROL_MIN_DOMAINS) {
      throw new Error(
        `Room "${room.id}" resolves ${domainCount} IPC domains; expected at least ${INFECTION_CONTROL_MIN_DOMAINS}`,
      );
    }

    if (isHighRiskRoom(room)) {
      if (
        overrides.length < 2 ||
        overrides.length > INFECTION_CONTROL_HIGH_RISK_MAX_OVERRIDES
      ) {
        throw new Error(
          `High-risk room "${room.id}" has ${overrides.length} room overrides; expected 2-${INFECTION_CONTROL_HIGH_RISK_MAX_OVERRIDES}`,
        );
      }
      if (resolved.length < INFECTION_CONTROL_HIGH_RISK_MIN_MEASURES) {
        throw new Error(
          `High-risk room "${room.id}" resolves ${resolved.length} measures; expected at least ${INFECTION_CONTROL_HIGH_RISK_MIN_MEASURES}`,
        );
      }
      if (
        !resolved.some((measure) => measure.designRequirement) ||
        !resolved.some((measure) => measure.operationalRequirement) ||
        !resolved.some((measure) => measure.verification)
      ) {
        throw new Error(
          `High-risk room "${room.id}" is missing design, operations or verification content`,
        );
      }
    } else if (overrides.length > INFECTION_CONTROL_OTHER_MAX_OVERRIDES) {
      throw new Error(
        `Room "${room.id}" has ${overrides.length} room overrides; expected at most ${INFECTION_CONTROL_OTHER_MAX_OVERRIDES}`,
      );
    }
  }

  return { measures };
}

function csvCell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function infectionControlCoverageRow(
  scope: "category" | "room",
  scopeId: string,
  name: string,
  category: string,
  highRisk: boolean | null,
  measures: InfectionControlMeasureInput[],
) {
  const confidenceOrder = ["high", "medium", "low"];
  const lowestConfidence = measures.reduce<string | null>(
    (lowest, measure) =>
      lowest === null ||
      confidenceOrder.indexOf(measure.confidence) >
        confidenceOrder.indexOf(lowest)
        ? measure.confidence
        : lowest,
    null,
  );
  const oldestVerifiedAt = measures.reduce<string | null>(
    (oldest, measure) => {
      const date = measure.lastVerifiedAt.toISOString().slice(0, 10);
      return oldest === null || date < oldest ? date : oldest;
    },
    null,
  );

  return [
    scope,
    scopeId,
    name,
    category,
    highRisk === null ? "" : String(highRisk),
    measures.length,
    new Set(measures.map((measure) => measure.domain)).size,
    measures.filter((measure) => measure.requirement === "mandatory").length,
    measures.filter((measure) => measure.designRequirement).length,
    measures.filter((measure) => measure.operationalRequirement).length,
    measures.filter((measure) => measure.verification).length,
    lowestConfidence ?? "",
    oldestVerifiedAt ?? "",
    measures
      .map((measure) => measure.measureId)
      .sort()
      .join(";"),
  ]
    .map(csvCell)
    .join(",");
}

function writeInfectionControlCoverage(
  measures: InfectionControlMeasureInput[],
  catalog: PlannerCatalog,
) {
  const categoryBaselines = new Map<string, InfectionControlMeasureInput[]>();
  for (const measure of measures) {
    if (measure.scope !== "category") {
      continue;
    }
    const rows = categoryBaselines.get(measure.scopeId) ?? [];
    rows.push(measure);
    categoryBaselines.set(measure.scopeId, rows);
  }

  const categories = Array.from(
    new Set(catalog.roomTemplates.map((room) => room.category)),
  );
  const lines = [
    [
      "scope",
      "scope_id",
      "name",
      "category",
      "is_high_risk",
      "measure_count",
      "domain_count",
      "mandatory_count",
      "design_measures",
      "operations_measures",
      "verification_measures",
      "lowest_confidence",
      "oldest_verified_at",
      "measure_ids",
    ].join(","),
  ];

  for (const category of categories) {
    lines.push(
      infectionControlCoverageRow(
        "category",
        category,
        category,
        category,
        null,
        categoryBaselines.get(category) ?? [],
      ),
    );
  }

  for (const room of catalog.roomTemplates) {
    const overrides = measures.filter(
      (measure) =>
        measure.scope === "room" && measure.scopeId === room.id,
    );
    const resolved = resolveInfectionControlRows(
      categoryBaselines.get(room.category) ?? [],
      overrides,
    );
    lines.push(
      infectionControlCoverageRow(
        "room",
        room.id,
        room.name,
        room.category,
        isHighRiskRoom(room),
        resolved,
      ),
    );
  }

  writeFileSync(
    resolve(
      process.cwd(),
      "prisma/data/catalog-infection-control-coverage.csv",
    ),
    `${lines.join("\n")}\n`,
  );
}

async function seedFacilities() {
  for (const [facilityIndex, facility] of facilityFixtures.entries()) {
    const { zones, projects, ...scalars } = facility;

    await prisma.$transaction(async (tx) => {
      await tx.facility.upsert({
        where: { slug: facility.slug },
        update: { ...scalars, sortOrder: facilityIndex },
        create: { ...scalars, sortOrder: facilityIndex },
      });

      // Reference data owned by the facility: replace it wholesale so the
      // seed is idempotent and removed fixtures do not linger.
      await tx.zone.deleteMany({ where: { facilitySlug: facility.slug } });
      await tx.capitalProject.deleteMany({
        where: { facilitySlug: facility.slug },
      });

      await tx.zone.createMany({
        data: zones.map((zone, index) => ({
          ...zone,
          facilitySlug: facility.slug,
          sortOrder: index,
        })),
      });

      await tx.capitalProject.createMany({
        data: projects.map((project, index) => ({
          id: project.id,
          facilitySlug: facility.slug,
          name: project.name,
          category: project.category,
          phase: project.phase,
          budgetCents: BigInt(project.budgetCents),
          startYear: project.startYear,
          targetYear: project.targetYear,
          progressPct: project.progressPct,
          description: project.description,
          sortOrder: index,
        })),
      });
    }, { maxWait: 30_000, timeout: 120_000 });
  }
}

function writeDesignRequirementCoverage(
  requirements: DesignRequirementInput[],
  catalog: PlannerCatalog,
  roomMap: Map<string, IhfgRoomMapInput>,
) {
  const general = requirements.filter(
    (requirement) => requirement.scope === "general",
  );
  const categoryBaselines = new Map<string, DesignRequirementInput[]>();
  for (const requirement of requirements) {
    if (requirement.scope !== "category") {
      continue;
    }
    const rows = categoryBaselines.get(requirement.scopeId) ?? [];
    rows.push(requirement);
    categoryBaselines.set(requirement.scopeId, rows);
  }

  const confidenceOrder = ["high", "medium", "low"];
  const lines = [
    [
      "scope",
      "scope_id",
      "name",
      "category",
      "ihfg_code",
      "ihfg_match_type",
      "minimum_area_sqm",
      "area_confidence",
      "requirement_count",
      "critical_count",
      "priority1_count",
      "priority2_count",
      "section_count",
      "lowest_confidence",
      "oldest_verified_at",
      "requirement_ids",
    ].join(","),
  ];

  for (const room of catalog.roomTemplates) {
    const mapping = roomMap.get(room.id);
    const roomRows = requirements.filter(
      (requirement) =>
        requirement.scope === "room" && requirement.scopeId === room.id,
    );
    const resolved = resolveDesignRequirementRows(
      general,
      categoryBaselines.get(room.category) ?? [],
      roomRows,
    );
    const lowestConfidence = resolved.reduce<string | null>(
      (lowest, requirement) =>
        lowest === null ||
        confidenceOrder.indexOf(requirement.confidence) >
          confidenceOrder.indexOf(lowest)
          ? requirement.confidence
          : lowest,
      null,
    );
    const oldestVerifiedAt = resolved.reduce<string | null>(
      (oldest, requirement) => {
        const date = requirement.lastVerifiedAt.toISOString().slice(0, 10);
        return oldest === null || date < oldest ? date : oldest;
      },
      null,
    );
    lines.push(
      [
        "room",
        room.id,
        room.name,
        room.category,
        mapping?.ihfgCode ?? "",
        mapping?.matchType ?? "unmapped",
        mapping?.minimumAreaSqm ?? room.defaultAreaSqm,
        mapping?.areaConfidence ?? "low",
        resolved.length,
        resolved.filter(
          (requirement) => requirement.priority === "critical",
        ).length,
        resolved.filter(
          (requirement) => requirement.priority === "priority-1",
        ).length,
        resolved.filter(
          (requirement) => requirement.priority === "priority-2",
        ).length,
        new Set(resolved.map((requirement) => requirement.section)).size,
        lowestConfidence ?? "",
        oldestVerifiedAt ?? "",
        resolved
          .map((requirement) => requirement.requirementId)
          .sort()
          .join(";"),
      ]
        .map(csvCell)
        .join(","),
    );
  }

  writeFileSync(
    resolve(
      process.cwd(),
      "prisma/data/catalog-design-requirement-coverage.csv",
    ),
    `${lines.join("\n")}\n`,
  );
}

async function seedCatalog() {
  const catalogs = [
    plannerCatalog,
    hotelPlannerCatalog,
    universityPlannerCatalog,
  ];
  const allAssets = catalogs.flatMap((catalog) => catalog.assetTemplates);
  const priceOverlay = loadPriceOverlay(allAssets);
  const infectionControl = loadInfectionControl(plannerCatalog);
  const design = loadDesignRequirements(plannerCatalog);
  const ihfgRoomMap = loadIhfgRoomMap(plannerCatalog);
  const egyCode = loadEgyCodeReference(plannerCatalog);

  for (const catalog of catalogs) {
    for (const room of catalog.roomTemplates) {
      const assetIds = room.recommendedSetup.map((item) => item.assetId);
      if (new Set(assetIds).size !== assetIds.length) {
        throw new Error(
          `Room "${room.id}" lists the same recommended asset more than once`,
        );
      }
    }

    assertValidStaffingCatalog(
      {
        vertical: catalog.vertical,
        departments: catalog.staffingDepartments,
        roles: catalog.staffRoles,
        lines: catalog.staffingLines,
      },
      catalog.roomTemplates,
      ROOM_STAFFING_DEPARTMENT,
    );

    assertValidBedClassCatalog(
      catalog,
      BED_CLASS_ROOM_MAP[catalog.vertical],
    );

    assertValidBedAreaRules(
      catalog,
      catalog.vertical === "healthcare" ? BED_AREA_RULES : {},
    );

    assertValidRoomBedLimits(catalog);
    assertValidAccessibilityCatalog(catalog);
    assertValidUniversityCatalog(catalog);
  }

  await prisma.$transaction(
    async (tx) => {
      // Bed-area rules are admin-owned. Snapshot them before the catalog is
      // replaced so dashboard edits survive a re-seed, like staffing data.
      const existingBedAreaRules = new Map(
        (
          await tx.roomTemplate.findMany({
            select: {
              id: true,
              minimumAreaBasis: true,
              multiBedMinimumAreaPerBedSqm: true,
              bedAreaRuleSource: true,
              bedAreaRuleConfidence: true,
            },
          })
        ).map((row) => [row.id, row]),
      );

      // The catalog is reference data. Replace it wholesale; saved plans will
      // move to upserts once user plans reference these rows.
      await tx.infectionControlSource.deleteMany();
      await tx.infectionControlMeasure.deleteMany();
      await tx.designRequirementSource.deleteMany();
      await tx.designRequirement.deleteMany();
      await tx.egyCodeRoomSpec.deleteMany();
      await tx.egyCodeGeneralRule.deleteMany();
      await tx.egyCodeFinish.deleteMany();
      await tx.presetRoomAsset.deleteMany();
      await tx.presetRoom.deleteMany();
      await tx.presetFloor.deleteMany();
      await tx.buildingPreset.deleteMany();
      await tx.recommendedAsset.deleteMany();
      await tx.roomTemplate.deleteMany();
      await tx.bedClass.deleteMany();
      await tx.assetTemplate.deleteMany();

      for (const catalog of catalogs) {
        const {
          vertical,
          assetTemplates,
          bedClasses,
          roomTemplates,
          buildingPresets,
        } = catalog;

        await tx.bedClass.createMany({
          data: bedClasses.map((bedClass) => ({
            id: bedClass.id,
            vertical,
            name: bedClass.name,
            shortName: bedClass.shortName,
            group: bedClass.group,
            includeInBedCount: bedClass.includeInBedCount,
            unitLabel: bedClass.unitLabel ?? null,
            description: bedClass.description ?? null,
            sortOrder: bedClass.sortOrder,
          })),
        });

        await tx.assetTemplate.createMany({
          data: assetTemplates.map((asset, index) => {
            const price = priceOverlay.get(asset.id);
            if (!price) {
              throw new Error(`Missing price overlay for asset "${asset.id}"`);
            }

            return {
              id: asset.id,
              vertical,
              name: asset.name,
              category: asset.category,
              description: asset.description,
              unitCostCents: price.unitCostCents,
              priceConfidence: price.priceConfidence,
              priceSourceType: price.priceSourceType,
              priceSourceTitle: price.priceSourceTitle,
              priceSourcePublisher: price.priceSourcePublisher,
              priceSourceUrl: price.priceSourceUrl,
              priceCheckedAt: price.priceCheckedAt,
              priceBasis: price.priceBasis,
              utilities: asset.utilities,
              roomCategories:
                asset.roomCategories === "all" ? [] : asset.roomCategories,
              appliesToAllRooms: asset.roomCategories === "all",
              installation: asset.installation,
              sortOrder: index,
            };
          }),
        });

        const roomBedClassMap = BED_CLASS_ROOM_MAP[vertical];

        await tx.roomTemplate.createMany({
          data: roomTemplates.map((room, index) => {
            const ihfgRoom =
              vertical === "healthcare" ? ihfgRoomMap.get(room.id) : undefined;
            const defaultAreaSqm = ihfgRoom
              ? Math.max(room.defaultAreaSqm, ihfgRoom.minimumAreaSqm)
              : room.defaultAreaSqm;
            const authoredRule =
              vertical === "healthcare" ? BED_AREA_RULES[room.id] : undefined;
            const existingRule =
              vertical === "healthcare"
                ? existingBedAreaRules.get(room.id)
                : undefined;
            // Only treat a row as admin-owned when at least one rule column
            // was saved. Rows created before the rule columns existed are all
            // null and should receive the authored default on the first run.
            const savedRule =
              existingRule &&
              (existingRule.minimumAreaBasis !== null ||
                existingRule.multiBedMinimumAreaPerBedSqm !== null ||
                existingRule.bedAreaRuleSource !== null ||
                existingRule.bedAreaRuleConfidence !== null)
                ? existingRule
                : undefined;
            return {
              id: room.id,
              vertical,
              name: room.name,
              category: room.category,
              description: room.description,
              defaultAreaSqm,
              ihfgCode: ihfgRoom?.ihfgCode ?? null,
              ihfgName: ihfgRoom?.ihfgName ?? null,
              ihfgUrl: ihfgRoom?.ihfgUrl ?? null,
              ihfgMatchType: ihfgRoom?.matchType ?? null,
              minimumAreaSqm: ihfgRoom?.minimumAreaSqm ?? null,
              areaConfidence: ihfgRoom?.areaConfidence ?? null,
              minimumAreaBasis: savedRule
                ? savedRule.minimumAreaBasis
                : (authoredRule?.basis ??
                  (vertical === "healthcare" ? "room" : null)),
              multiBedMinimumAreaPerBedSqm: savedRule
                ? savedRule.multiBedMinimumAreaPerBedSqm
                : (authoredRule?.perBedSqm ?? null),
              bedAreaRuleSource: savedRule
                ? savedRule.bedAreaRuleSource
                : (authoredRule?.source ?? null),
              bedAreaRuleConfidence: savedRule
                ? savedRule.bedAreaRuleConfidence
                : (authoredRule?.confidence ?? null),
              patientBeds: room.patientBeds,
              defaultStudentSeats: room.defaultStudentSeats ?? 0,
              bathroomType: room.bathroomType ?? "none",
              accessibleBathroom: room.accessibleBathroom ?? false,
              accessible: room.accessible ?? false,
              defaultBedClassId: roomBedClassMap[room.id] ?? null,
              utilities: room.utilities,
              defaultServiceDepartmentCode:
                ROOM_TEMPLATE_DEFAULT_SERVICE_DEPARTMENT[room.id] || null,
              defaultStaffingDepartmentId:
                ROOM_STAFFING_DEPARTMENT[room.id] || null,
              sortOrder: index,
            };
          }),
        });

        await tx.recommendedAsset.createMany({
          data: roomTemplates.flatMap((room) =>
            room.recommendedSetup.map((asset, index) => ({
              roomId: room.id,
              assetId: asset.assetId,
              quantity: asset.quantity,
              sortOrder: index,
            })),
          ),
        });

        for (const [presetIndex, preset] of buildingPresets.entries()) {
          await tx.buildingPreset.create({
            data: {
              id: preset.id,
              vertical,
              name: preset.name,
              description: preset.description,
              sortOrder: presetIndex,
              floors: {
                create: preset.floors.map((name, index) => ({ name, index })),
              },
              rooms: {
                create: preset.rooms.map((room, roomIndex) => ({
                  floorIndex: room.floorIndex,
                  sortOrder: roomIndex,
                  template: { connect: { id: room.templateId } },
                  ...(room.assets?.length
                    ? {
                        assets: {
                          create: room.assets.map((asset, assetIndex) => ({
                            quantity: asset.quantity,
                            sortOrder: assetIndex,
                            asset: { connect: { id: asset.assetId } },
                          })),
                        },
                      }
                    : {}),
                })),
              },
            },
          });
        }
      }

      // University fields and programmes are seed-owned reference data, but
      // admin edits survive a re-seed. Authored rows are upserted unless the
      // row is admin-edited; non-edited rows removed from the source are
      // deleted. Admin-created rows are kept.
      const authoredFields = universityPlannerCatalog.universityFields;
      const authoredPrograms = universityPlannerCatalog.universityPrograms;
      const [existingFields, existingPrograms] = await Promise.all([
        tx.universityField.findMany({
          select: { id: true, adminEdited: true },
        }),
        tx.universityProgram.findMany({
          select: { id: true, adminEdited: true },
        }),
      ]);
      const adminFieldIds = new Set(
        existingFields
          .filter((field) => field.adminEdited)
          .map((field) => field.id),
      );
      const adminProgramIds = new Set(
        existingPrograms
          .filter((program) => program.adminEdited)
          .map((program) => program.id),
      );
      const authoredFieldIds = new Set(authoredFields.map((field) => field.id));
      const authoredProgramIds = new Set(
        authoredPrograms.map((program) => program.id),
      );

      await tx.universityProgram.deleteMany({
        where: {
          adminEdited: false,
          id: {
            notIn: existingPrograms
              .filter(
                (program) =>
                  program.adminEdited || authoredProgramIds.has(program.id),
              )
              .map((program) => program.id),
          },
        },
      });
      await tx.universityField.deleteMany({
        where: {
          adminEdited: false,
          id: {
            notIn: existingFields
              .filter(
                (field) =>
                  field.adminEdited || authoredFieldIds.has(field.id),
              )
              .map((field) => field.id),
          },
        },
      });

      for (const field of authoredFields) {
        if (adminFieldIds.has(field.id)) {
          continue;
        }
        await tx.universityField.upsert({
          where: { id: field.id },
          update: {
            name: field.name,
            description: field.description,
            sortOrder: field.sortOrder,
            adminEdited: false,
          },
          create: {
            id: field.id,
            name: field.name,
            description: field.description,
            sortOrder: field.sortOrder,
          },
        });
      }
      for (const program of authoredPrograms) {
        if (adminProgramIds.has(program.id)) {
          continue;
        }
        await tx.universityProgram.upsert({
          where: { id: program.id },
          update: {
            fieldId: program.fieldId,
            name: program.name,
            description: program.description,
            requiredRooms:
              program.requiredRooms as unknown as Prisma.InputJsonValue,
            recommendedRooms:
              program.recommendedRooms as unknown as Prisma.InputJsonValue,
            sortOrder: program.sortOrder,
            adminEdited: false,
          },
          create: {
            id: program.id,
            fieldId: program.fieldId,
            name: program.name,
            description: program.description,
            requiredRooms:
              program.requiredRooms as unknown as Prisma.InputJsonValue,
            recommendedRooms:
              program.recommendedRooms as unknown as Prisma.InputJsonValue,
            sortOrder: program.sortOrder,
          },
        });
      }

      // Staffing is admin-owned baseline data. Authored departments and roles
      // are only inserted when their id (or vertical/name) is missing so admin
      // edits survive a re-seed. Starter shift lines are inserted only when
      // that vertical has no lines yet, for the same reason.
      for (const catalog of catalogs) {
        await tx.staffingDepartment.createMany({
          data: catalog.staffingDepartments.map((department) => ({
            id: department.id,
            vertical: department.vertical,
            name: department.name,
            departmentType: department.departmentType,
            description: department.description ?? null,
            sortOrder: department.sortOrder,
          })),
          skipDuplicates: true,
        });

        await tx.staffRole.createMany({
          data: catalog.staffRoles.map((role) => ({
            id: role.id,
            vertical: role.vertical,
            staffType: role.staffType,
            discipline: role.discipline,
            name: role.name,
            grade: role.grade ?? null,
            description: role.description ?? null,
            departmentIds: role.departmentIds,
            sortOrder: role.sortOrder,
          })),
          skipDuplicates: true,
        });

        const existingLineCount = await tx.staffingLine.count({
          where: { vertical: catalog.vertical },
        });

        if (existingLineCount === 0) {
          // An admin may have deleted an authored department or role and
          // re-created one with the same name but a different id, so the
          // authored id is skipped by the unique name. Insert only starter
          // lines whose department and role still exist and are compatible.
          const [existingDepartments, existingRoles] = await Promise.all([
            tx.staffingDepartment.findMany({
              where: { vertical: catalog.vertical },
              select: { id: true },
            }),
            tx.staffRole.findMany({
              where: { vertical: catalog.vertical },
              select: { id: true, departmentIds: true },
            }),
          ]);
          const departmentIds = new Set(
            existingDepartments.map((department) => department.id),
          );
          const rolesById = new Map(
            existingRoles.map((role) => [role.id, role]),
          );

          const starterLines = catalog.staffingLines.filter((line) => {
            const role = rolesById.get(line.roleId);
            return (
              departmentIds.has(line.departmentId) &&
              role?.departmentIds.includes(line.departmentId)
            );
          });

          await tx.staffingLine.createMany({
            data: starterLines.map((line) => ({
              id: line.id,
              vertical: line.vertical,
              departmentId: line.departmentId,
              roleId: line.roleId,
              shiftLabel: line.shiftLabel,
              employmentType: line.employmentType,
              staffCount: line.staffCount,
              hoursPerShift: line.hoursPerShift,
              shiftsPerWeek: line.shiftsPerWeek,
              notes: line.notes ?? null,
              sortOrder: line.sortOrder,
            })),
          });
        }
      }

      // IPC reference data is healthcare-only for now. The CSV files are the
      // authored source; the generated coverage CSV is refreshed after commit.
      await tx.infectionControlMeasure.createMany({
        data: infectionControl.measures.map((measure) => {
          const { sources, ...row } = measure;
          void sources;
          return row;
        }),
      });
      await tx.infectionControlSource.createMany({
        data: infectionControl.measures.flatMap((measure) =>
          measure.sources.map((source) => ({
            ...source,
            measureId: measure.measureId,
          })),
        ),
      });

      // iHFG design requirements are healthcare-only. General rows apply to
      // every hospital room; room rows are extracted from linked RDS pages.
      await tx.designRequirement.createMany({
        data: design.requirements.map((requirement) => {
          const { sources, ...row } = requirement;
          void sources;
          return row;
        }),
      });
      await tx.designRequirementSource.createMany({
        data: design.requirements.flatMap((requirement) =>
          requirement.sources.map((source) => ({
            ...source,
            requirementId: requirement.requirementId,
          })),
        ),
      });

      // GAHAR-EgyCode room specifications, general rules and finish criteria
      // are healthcare-only seed-owned reference data.
      await tx.egyCodeRoomSpec.createMany({ data: egyCode.specs });
      await tx.egyCodeGeneralRule.createMany({ data: egyCode.generalRules });
      await tx.egyCodeFinish.createMany({ data: egyCode.finishes });
    },
    { maxWait: 30_000, timeout: 900_000 },
  );

  writeInfectionControlCoverage(infectionControl.measures, plannerCatalog);
  writeDesignRequirementCoverage(
    design.requirements,
    plannerCatalog,
    ihfgRoomMap,
  );
}

/**
 * Seeds explicit role-template rows for every managed role from the code
 * defaults. Existing rows are never touched so super-admin template edits
 * survive a re-seed; delete the rows (or use /admin/roles Reset) to restore
 * defaults.
 */
async function seedRolePermissions() {
  const capabilities = CAPABILITY_DEFINITIONS.filter(
    (definition) => !definition.superAdminOnly,
  );
  const rows = MANAGED_ROLES.flatMap((role) => {
    const defaults = new Set(DEFAULT_ROLE_CAPABILITIES[role]);
    return capabilities.map((definition) => ({
      role,
      capability: definition.id,
      allowed: defaults.has(definition.id),
    }));
  });
  await prisma.rolePermission.createMany({
    data: rows,
    skipDuplicates: true,
  });
}

/**
 * Seeds starter FAQ rows only when the table is empty so dashboard CRUD edits
 * and deletions survive a re-seed.
 */
async function seedFaqItems() {
  if ((await prisma.faqItem.count()) > 0) {
    return;
  }
  await prisma.faqItem.createMany({
    data: STARTER_FAQ_ITEMS,
    skipDuplicates: true,
  });
}

async function main() {
  await seedFacilities();
  await seedCatalog();
  await seedRolePermissions();
  await seedFaqItems();

  const [
    facilities,
    zones,
    projects,
    rooms,
    assets,
    bedClasses,
    presets,
    priceGroups,
    infectionControlMeasures,
    infectionControlSources,
    designRequirements,
    designRequirementSources,
    egyCodeRoomSpecs,
    egyCodeGeneralRules,
    egyCodeFinishes,
    staffingDepartments,
    staffRoles,
    staffingLines,
  ] = await Promise.all([
    prisma.facility.count(),
    prisma.zone.count(),
    prisma.capitalProject.count(),
    prisma.roomTemplate.count(),
    prisma.assetTemplate.count(),
    prisma.bedClass.count(),
    prisma.buildingPreset.count(),
    prisma.assetTemplate.groupBy({
      by: ["priceConfidence"],
      _count: { _all: true },
    }),
    prisma.infectionControlMeasure.count(),
    prisma.infectionControlSource.count(),
    prisma.designRequirement.count(),
    prisma.designRequirementSource.count(),
    prisma.egyCodeRoomSpec.count(),
    prisma.egyCodeGeneralRule.count(),
    prisma.egyCodeFinish.count(),
    prisma.staffingDepartment.count(),
    prisma.staffRole.count(),
    prisma.staffingLine.count(),
  ]);

  console.log("Seed complete", {
    facilities,
    zones,
    projects,
    rooms,
    assets,
    bedClasses,
    presets,
    infectionControlMeasures,
    infectionControlSources,
    designRequirements,
    designRequirementSources,
    egyCodeRoomSpecs,
    egyCodeGeneralRules,
    egyCodeFinishes,
    staffingDepartments,
    staffRoles,
    staffingLines,
    priceConfidence: Object.fromEntries(
      priceGroups.map((group) => [
        group.priceConfidence,
        group._count._all,
      ]),
    ),
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
