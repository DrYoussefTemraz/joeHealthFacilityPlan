import type { ReactNode } from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

import {
  assetCategoryLabels,
  assetPriorityLabels,
  bathroomTypeLabels,
  egyCodeAreaStatusLabels,
  egyCodeMatchTypeLabels,
  plannerVerticalLabels,
  roomCategoryLabels,
} from "@/components/labels";
import {
  formatArea,
  formatCurrency,
  formatDuration,
  formatPercent,
} from "@/lib/format";
import { plannerVerticals } from "@/lib/planner-verticals";
import type { PlanReport } from "@/lib/plans/report";
import type { PlannerPlanMeta, RoomCategory } from "@/lib/types";

const BRAND = "#0f5f5a";
const INK = "#1f2937";
const MUTED = "#5b6574";
const BORDER = "#d8dee6";
const SOFT = "#f1f5f8";
const WARN_BG = "#fff4dc";
const WARN_INK = "#8a5a00";
const CRIT_BG = "#fde8e8";
const CRIT_INK = "#9b1c1c";
const GOOD_BG = "#e6f4ea";
const GOOD_INK = "#1e6b3a";

const CONTENT_WIDTH = 523;

const styles = StyleSheet.create({
  coverPage: {
    paddingTop: 54,
    paddingBottom: 48,
    paddingHorizontal: 36,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: INK,
    backgroundColor: "#ffffff",
  },
  page: {
    paddingTop: 52,
    paddingBottom: 46,
    paddingHorizontal: 36,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: INK,
    lineHeight: 1.35,
  },
  fixedHeader: {
    position: "absolute",
    top: 22,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 0.7,
    borderBottomColor: BORDER,
    paddingBottom: 5,
    fontSize: 7.5,
    color: MUTED,
  },
  fixedFooter: {
    position: "absolute",
    top: 812,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.7,
    borderTopColor: BORDER,
    paddingTop: 5,
    fontSize: 7,
    color: MUTED,
  },
  coverBrand: {
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: BRAND,
    fontFamily: "Helvetica-Bold",
  },
  coverTitle: {
    marginTop: 12,
    fontSize: 27,
    lineHeight: 1.15,
    fontFamily: "Helvetica-Bold",
    color: INK,
  },
  coverSubtitle: {
    marginTop: 8,
    fontSize: 11,
    color: MUTED,
  },
  coverRule: {
    marginTop: 18,
    marginBottom: 16,
    height: 2,
    backgroundColor: BRAND,
    width: 96,
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 4,
  },
  metaItem: {
    width: 250,
    marginBottom: 8,
    paddingRight: 8,
  },
  metaLabel: {
    fontSize: 7.5,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: MUTED,
  },
  metaValue: {
    marginTop: 1.5,
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
  },
  metricRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 4,
  },
  metricCard: {
    width: 124,
    marginRight: 8,
    marginBottom: 8,
    padding: 8,
    borderWidth: 0.7,
    borderColor: BORDER,
    borderRadius: 6,
    backgroundColor: SOFT,
  },
  metricCardWide: {
    width: 164,
  },
  metricLabel: {
    fontSize: 7,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: MUTED,
  },
  metricValue: {
    marginTop: 3,
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: INK,
  },
  metricDetail: {
    marginTop: 2,
    fontSize: 7,
    color: MUTED,
  },
  disclaimerBox: {
    marginTop: 14,
    padding: 10,
    borderRadius: 6,
    borderWidth: 0.7,
    borderColor: "#e6cf9a",
    backgroundColor: WARN_BG,
    color: WARN_INK,
    fontSize: 8.5,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: BRAND,
    borderBottomWidth: 1,
    borderBottomColor: BRAND,
    paddingBottom: 4,
    marginBottom: 8,
  },
  subTitle: {
    marginTop: 8,
    marginBottom: 5,
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: INK,
  },
  paragraph: {
    fontSize: 8.5,
    color: INK,
    marginBottom: 6,
  },
  muted: {
    fontSize: 8,
    color: MUTED,
  },
  staffingMeta: {
    fontSize: 8,
    color: MUTED,
    marginBottom: 2,
  },
  staffingRooms: {
    fontSize: 8,
    color: INK,
    marginBottom: 5,
  },
  table: {
    borderWidth: 0.7,
    borderColor: BORDER,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 6,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: SOFT,
    borderBottomWidth: 0.7,
    borderBottomColor: BORDER,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
    minHeight: 15,
  },
  tableRowLast: {
    borderBottomWidth: 0,
  },
  tableRowAlt: {
    backgroundColor: "#fafbfc",
  },
  cell: {
    paddingVertical: 4,
    paddingHorizontal: 5,
    fontSize: 7.4,
    color: INK,
  },
  headerCell: {
    paddingVertical: 5,
    paddingHorizontal: 5,
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.3,
    color: MUTED,
  },
  alignRight: {
    textAlign: "right",
  },
  bold: {
    fontFamily: "Helvetica-Bold",
  },
  roomCard: {
    borderWidth: 0.7,
    borderColor: BORDER,
    borderRadius: 5,
    padding: 8,
    marginBottom: 8,
  },
  roomHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  roomName: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: INK,
  },
  roomMeta: {
    fontSize: 7.5,
    color: MUTED,
    marginTop: 1,
  },
  roomGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 3,
  },
  roomGridItem: {
    width: 168,
    marginBottom: 3,
    paddingRight: 8,
  },
  roomGridLabel: {
    fontSize: 6.8,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  roomGridValue: {
    fontSize: 7.8,
    color: INK,
  },
  roomListLabel: {
    marginTop: 4,
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  roomListLine: {
    fontSize: 7.4,
    color: INK,
    marginTop: 1.5,
  },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 999,
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
  },
  badgeGood: { backgroundColor: GOOD_BG, color: GOOD_INK },
  badgeWarn: { backgroundColor: WARN_BG, color: WARN_INK },
  badgeCrit: { backgroundColor: CRIT_BG, color: CRIT_INK },
  badgeNeutral: { backgroundColor: SOFT, color: MUTED },
  checkRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
    paddingVertical: 4,
  },
  checkLabel: {
    width: 145,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
  },
  checkDetail: {
    flex: 1,
    fontSize: 8,
    color: MUTED,
    paddingRight: 6,
  },
  infoBox: {
    marginTop: 6,
    padding: 8,
    borderRadius: 5,
    borderWidth: 0.7,
    borderColor: BORDER,
    backgroundColor: SOFT,
    fontSize: 8,
    color: INK,
  },
  warnBox: {
    marginTop: 6,
    marginBottom: 6,
    padding: 7,
    borderRadius: 5,
    backgroundColor: WARN_BG,
    color: WARN_INK,
    fontSize: 8,
  },
  critBox: {
    marginTop: 6,
    marginBottom: 6,
    padding: 7,
    borderRadius: 5,
    backgroundColor: CRIT_BG,
    color: CRIT_INK,
    fontSize: 8,
  },
  listItem: {
    fontSize: 8.4,
    marginBottom: 3,
    color: INK,
  },
  stepNumber: {
    fontFamily: "Helvetica-Bold",
    color: BRAND,
  },
});

/**
 * Replace characters that are missing from the built-in PDF fonts (Helvetica
 * uses WinAnsi encoding) with readable ASCII equivalents.
 */
export function safePdfText(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value)
    .replace(/\u2192/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2013/g, "-")
    .replace(/\u2014/g, " - ")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "-")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g, "?");
}

function en(value: string | number | null | undefined): string {
  return safePdfText(value);
}

function formatTimestamp(iso: string | null): string {
  if (!iso) {
    return "-";
  }
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function formatEgpPdf(amount: number): string {
  return `${new Intl.NumberFormat("en-US").format(amount)} EGP`;
}

function verticalLabel(vertical: PlannerPlanMeta["vertical"]): string {
  return plannerVerticalLabels[vertical];
}

function verticalNoun(vertical: PlannerPlanMeta["vertical"]): string {
  return vertical === "healthcare"
    ? "hospital"
    : vertical === "hospitality"
      ? "hotel"
      : "university";
}

function verticalStatus(meta: PlannerPlanMeta): string {
  return meta.status === "completed" ? "Completed" : "Draft";
}

type CellProps = {
  width: number;
  align?: "left" | "right";
  bold?: boolean;
  children: ReactNode;
};

function nodeText(value: ReactNode): string {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean"
  ) {
    return "";
  }
  if (Array.isArray(value)) {
    return value.map(nodeText).join("");
  }
  if (typeof value === "string" || typeof value === "number") {
    return safePdfText(value);
  }
  return safePdfText(String(value));
}

function Cell({ width, align, bold, children }: CellProps) {
  return (
    <Text
      style={[
        styles.cell,
        { width },
        align === "right" ? styles.alignRight : {},
        bold ? styles.bold : {},
      ]}
    >
      {nodeText(children)}
    </Text>
  );
}

type HeaderCellProps = {
  width: number;
  align?: "left" | "right";
  children: string;
};

function HeaderCell({ width, align, children }: HeaderCellProps) {
  return (
    <Text
      style={[
        styles.headerCell,
        { width },
        align === "right" ? styles.alignRight : {},
      ]}
    >
      {en(children)}
    </Text>
  );
}

type TableProps = {
  columns: HeaderCellProps[];
  rows: ReactNode[];
  emptyText?: string;
};

function DataTablePdf({ columns, rows, emptyText = "No rows." }: TableProps) {
  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        {columns.map((column) => (
          <HeaderCell
            key={`${column.children}-${column.width}`}
            width={column.width}
            align={column.align}
          >
            {column.children}
          </HeaderCell>
        ))}
      </View>
      {rows.length === 0 ? (
        <View style={styles.tableRow}>
          <Text style={[styles.cell, { width: CONTENT_WIDTH }]}>
            {en(emptyText)}
          </Text>
        </View>
      ) : (
        rows.map((row, index) => (
          <View
            key={index}
            wrap={false}
            style={[
              styles.tableRow,
              index % 2 === 1 ? styles.tableRowAlt : {},
              index === rows.length - 1 ? styles.tableRowLast : {},
            ]}
          >
            {row}
          </View>
        ))
      )}
    </View>
  );
}

function MetricCard({
  label,
  value,
  detail,
  wide = false,
}: {
  label: string;
  value: string | number;
  detail?: string;
  wide?: boolean;
}) {
  return (
    <View style={[styles.metricCard, wide ? styles.metricCardWide : {}]}>
      <Text style={styles.metricLabel}>{en(label)}</Text>
      <Text style={styles.metricValue}>{en(value)}</Text>
      {detail ? <Text style={styles.metricDetail}>{en(detail)}</Text> : null}
    </View>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{en(label)}</Text>
      <Text style={styles.metaValue}>{en(value)}</Text>
    </View>
  );
}

function StatusBadge({
  children,
  tone,
}: {
  children: string;
  tone: "good" | "warn" | "crit" | "neutral";
}) {
  const toneStyle =
    tone === "good"
      ? styles.badgeGood
      : tone === "warn"
        ? styles.badgeWarn
        : tone === "crit"
          ? styles.badgeCrit
          : styles.badgeNeutral;
  return <Text style={[styles.badge, toneStyle]}>{en(children)}</Text>;
}

function TableRowWrapper({
  children,
  even,
}: {
  children: ReactNode;
  even: boolean;
}) {
  return (
    <View style={[styles.tableRow, even ? styles.tableRowAlt : {}]}>
      {children}
    </View>
  );
}

export function PlanPdfDocument({
  report,
  meta,
}: {
  report: PlanReport;
  meta: PlannerPlanMeta;
}) {
  const vertical = report.vertical;
  const content = plannerVerticals[vertical];
  const accent = content.theme.pdfAccent;
  const accentSectionTitle = [
    styles.sectionTitle,
    { color: accent, borderBottomColor: accent },
  ];
  const accentStepNumber = [styles.stepNumber, { color: accent }];
  const summary = report.summary;
  const site = report.site;
  const totalAssetCost = report.billOfMaterials.reduce(
    (total, row) => total + row.extendedCostCents,
    0,
  );
  const hasServices = Boolean(report.serviceSummary);
  const egyCode =
    report.vertical === "healthcare" ? report.egyCode : null;
  const hasDesign = Boolean(
    report.designRequirements || egyCode || report.infectionControl,
  );
  const hasUniversity = Boolean(report.universityCoverage);
  const servicesNumber = hasServices ? 8 : null;
  const designNumber = hasDesign ? 8 + (hasServices ? 1 : 0) : null;
  const universityNumber = hasUniversity
    ? 8 + (hasServices ? 1 : 0) + (hasDesign ? 1 : 0)
    : null;
  const accessibilityNumber =
    8 + (hasServices ? 1 : 0) + (hasDesign ? 1 : 0) + (hasUniversity ? 1 : 0);
  const actionNumber = accessibilityNumber + 1;
  const roomCategory = (category: string) =>
    roomCategoryLabels[category as RoomCategory] ?? category;
  const bathLabel = (type: string) =>
    bathroomTypeLabels[type as keyof typeof bathroomTypeLabels] ?? type;

  const roomRows = report.floors.flatMap((floor) =>
    floor.rooms
      .slice()
      .sort(
        (a, b) =>
          a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
      )
      .map((room) => ({ floor, room })),
  );

  return (
    <Document
      title={`${meta.name} - JoeHealthPlan ${verticalNoun(vertical)} plan`}
      author="JoeHealthPlan"
      subject="Preliminary facility plan"
      creator="JoeHealthPlan"
    >
      <Page size="A4" style={styles.coverPage}>
        <Text style={[styles.coverBrand, { color: accent }]}>
          JoeHealthPlan · {verticalLabel(vertical)}
        </Text>
        <Text style={styles.coverTitle}>{en(meta.name)}</Text>
        <Text style={styles.coverSubtitle}>
          Preliminary facility plan · {verticalStatus(meta)} · revision{" "}
          {meta.revision}
        </Text>
        <View style={[styles.coverRule, { backgroundColor: accent }]} />

        <View style={styles.metaGrid}>
          <MetaItem label="Planner" value={verticalLabel(vertical)} />
          <MetaItem label="Status" value={verticalStatus(meta)} />
          <MetaItem label="Owner" value={meta.ownerName || "Not provided"} />
          <MetaItem label="Owner email" value={meta.ownerEmail || "Not provided"} />
          <MetaItem
            label="Last edited by"
            value={meta.lastEditedBy === "admin" ? "Administrator" : "Planner"}
          />
          <MetaItem label="Plan reference" value={meta.id} />
          <MetaItem
            label="Created"
            value={`${formatTimestamp(meta.createdAt)} UTC`}
          />
          <MetaItem
            label="Last updated"
            value={`${formatTimestamp(meta.updatedAt)} UTC`}
          />
          {meta.completedAt ? (
            <MetaItem
              label="Completed"
              value={`${formatTimestamp(meta.completedAt)} UTC`}
            />
          ) : null}
        </View>

        <Text style={styles.subTitle}>Plan at a glance</Text>
        <View style={styles.metricRow}>
          <MetricCard label="Floors" value={summary.floorCount} />
          <MetricCard label="Rooms & spaces" value={summary.roomCount} />
          {vertical === "universities" ? (
            <MetricCard
              label="Student seats"
              value={summary.studentSeats.toLocaleString("en-US")}
              detail={`${summary.roomCount} planned rooms & spaces`}
            />
          ) : (
            <MetricCard
              label="Included beds"
              value={summary.includedBeds}
              detail={
                summary.studentSeats > 0
                  ? `${summary.studentSeats.toLocaleString("en-US")} student seats`
                  : `${summary.allBedSpaces} total bed spaces`
              }
            />
          )}
          <MetricCard
            label="Net room area"
            value={formatArea(summary.areaSqm)}
          />
          <MetricCard
            label="Asset cost estimate"
            value={formatCurrency(summary.assetCostCents)}
            detail={`${summary.assetQuantity} item quantities`}
          />
          <MetricCard
            label="Staffing"
            value={`${report.staffing.totalHeadcount} staff`}
            detail={`${report.staffing.totalFte.toFixed(2)} FTE (48-hour week)`}
          />
          {report.serviceSummary ? (
            <MetricCard
              label="Services"
              value={report.serviceSummary.serviceCount}
              detail={`${formatEgpPdf(report.serviceSummary.chargeEgp)} priced charges`}
            />
          ) : null}
          <MetricCard
            label="Accessibility"
            value={`${report.accessibility.accessibleRoomCount} rooms`}
            detail={`${report.accessibility.accessibleBathroomCount} accessible bathrooms`}
          />
        </View>

        {meta.adminNotes ? (
          <View style={styles.infoBox}>
            <Text style={styles.bold}>Admin notes</Text>
            <Text style={{ marginTop: 2 }}>{en(meta.adminNotes)}</Text>
          </View>
        ) : null}

        <View style={styles.disclaimerBox}>
          <Text style={styles.bold}>Preliminary planning document</Text>
          <Text style={{ marginTop: 2 }}>{en(content.disclaimer)}</Text>
          <Text style={{ marginTop: 2 }}>
            Cost, utility, staffing, service and design figures are
            preliminary estimates and planning prompts. They are not
            procurement, clinical, accreditation or design guidance.
          </Text>
        </View>

        <Text style={[styles.muted, { marginTop: 14 }]}>
          Generated {en(formatTimestamp(report.generatedAt))} UTC from the saved
          database plan. Exporting a newer unsaved browser draft is not
          included.
        </Text>
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.fixedHeader} fixed>
          <Text>{en(meta.name)}</Text>
          <Text>
            {en(verticalLabel(vertical))} · revision {meta.revision} ·{" "}
            {en(verticalStatus(meta))}
          </Text>
        </View>
        <View style={styles.fixedFooter} fixed>
          <Text
            fixed
            render={({ pageNumber, totalPages }) =>
              `JoeHealthPlan · preliminary planning estimates · Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>1. Executive summary</Text>
          <Text style={styles.paragraph}>
            {en(meta.name)} is a {verticalNoun(vertical)} plan with{" "}
            {summary.floorCount}{" "}
            {summary.floorCount === 1 ? "floor" : "floors"}, {summary.roomCount}{" "}
            {summary.roomCount === 1 ? "room" : "rooms"} and{" "}
            {formatArea(summary.areaSqm)} of net room area.{" "}
            The current saved plan includes{" "}
            {vertical === "universities"
              ? `${summary.studentSeats.toLocaleString("en-US")} student seats`
              : `${summary.includedBeds} included ${
                  summary.includedBeds === 1 ? "bed" : "beds"
                }${
                  summary.studentSeats > 0
                    ? `, ${summary.studentSeats.toLocaleString("en-US")} student seats`
                    : ""
                }`}
            , {summary.assetQuantity.toLocaleString("en-US")} item quantities with
            an estimated asset cost of {formatCurrency(summary.assetCostCents)}, and{" "}
            {report.staffing.totalHeadcount} staff ({report.staffing.totalFte.toFixed(2)}{" "}
            FTE on a 48-hour week).{" "}
            {report.serviceSummary
              ? `The plan includes ${report.serviceSummary.serviceCount} service lines with ${formatEgpPdf(report.serviceSummary.chargeEgp)} in priced charges.`
              : ""}
          </Text>
          <Text style={styles.paragraph}>
            Site capacity: {formatArea(site.landAreaSqm)} of land with a{" "}
            {formatPercent(site.footprintPercent)} Foot Print (
            {formatArea(site.footprintAreaSqm)}). The government allowance is{" "}
            {site.allowedFloorCount} ground/upper{" "}
            {site.allowedFloorCount === 1 ? "floor" : "floors"} (
            {formatArea(site.allowedBuildingAreaSqm)}) plus{" "}
            {formatArea(site.futureExtensionAreaSqm)} future extension; total
            building area is {formatArea(site.totalBuildingAreaSqm)}, leaving{" "}
            {formatArea(site.remainingBuildingAreaSqm)} allowed.
          </Text>

          <Text style={styles.subTitle}>Asset estimate by category</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <HeaderCell width={260}>Category</HeaderCell>
              <HeaderCell width={130} align="right">
                Quantity
              </HeaderCell>
              <HeaderCell width={133} align="right">
                Estimated cost
              </HeaderCell>
            </View>
            {summary.categories.map((row, index) => (
              <TableRowWrapper key={row.category} even={index % 2 === 1}>
                <Cell width={260}>{assetCategoryLabels[row.category]}</Cell>
                <Cell width={130} align="right">
                  {row.quantity}
                </Cell>
                <Cell width={133} align="right">
                  {formatCurrency(row.costCents)}
                </Cell>
              </TableRowWrapper>
            ))}
            <TableRowWrapper even={false}>
              <Cell width={260} bold>
                Preliminary total
              </Cell>
              <Cell width={130} align="right" bold>
                {summary.assetQuantity}
              </Cell>
              <Cell width={133} align="right" bold>
                {formatCurrency(totalAssetCost)}
              </Cell>
            </TableRowWrapper>
          </View>

          <Text style={styles.subTitle}>Asset estimate by priority</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <HeaderCell width={260}>Priority</HeaderCell>
              <HeaderCell width={130} align="right">
                Quantity
              </HeaderCell>
              <HeaderCell width={133} align="right">
                Estimated cost
              </HeaderCell>
            </View>
            {summary.priorities.map((row, index) => (
              <TableRowWrapper key={row.priority} even={index % 2 === 1}>
                <Cell width={260}>{assetPriorityLabels[row.priority]}</Cell>
                <Cell width={130} align="right">
                  {row.quantity}
                </Cell>
                <Cell width={133} align="right">
                  {formatCurrency(row.costCents)}
                </Cell>
              </TableRowWrapper>
            ))}
          </View>

          {summary.utilities.length > 0 ? (
            <Text style={styles.muted}>
              Utilities required by placed rooms and items:{" "}
              {en(summary.utilities.join(", "))}.
            </Text>
          ) : null}
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>2. Site & building limits</Text>
          <DataTablePdf
            columns={[
              { width: 245, children: "Measure" },
              { width: 140, children: "Value" },
              { width: 138, children: "Notes" },
            ]}
            rows={[
              <>
                <Cell width={245}>Land area</Cell>
                <Cell width={140}>{formatArea(site.landAreaSqm)}</Cell>
                <Cell width={138}>Total site area</Cell>
              </>,
              <>
                <Cell width={245}>Foot Print</Cell>
                <Cell width={140}>
                  {formatArea(site.footprintAreaSqm)} (
                  {formatPercent(site.footprintPercent)})
                </Cell>
                <Cell width={138}>Of the land area</Cell>
              </>,
              <>
                <Cell width={245}>Allowed ground and upper floors</Cell>
                <Cell width={140}>{site.allowedFloorCount}</Cell>
                <Cell width={138}>Government-permitted count</Cell>
              </>,
              <>
                <Cell width={245}>Government building allowance</Cell>
                <Cell width={140}>
                  {formatArea(site.allowedBuildingAreaSqm)}
                </Cell>
                <Cell width={138}>Foot Print x allowed floors</Cell>
              </>,
              <>
                <Cell width={245}>Future extension allowance</Cell>
                <Cell width={140}>
                  {formatArea(site.futureExtensionAreaSqm)} (
                  {formatPercent(site.futureExtensionPercent)})
                </Cell>
                <Cell width={138}>Share of one Foot Print</Cell>
              </>,
              <>
                <Cell width={245}>Total allowed area</Cell>
                <Cell width={140}>
                  {formatArea(site.totalAllowedBuildingAreaSqm)}
                </Cell>
                <Cell width={138}>Including extension</Cell>
              </>,
              <>
                <Cell width={245}>Total building area</Cell>
                <Cell width={140}>
                  {formatArea(site.totalBuildingAreaSqm)}
                </Cell>
                <Cell width={138}>Excluding unbuilt allowance</Cell>
              </>,
              <>
                <Cell width={245}>Remaining allowed area</Cell>
                <Cell width={140}>
                  {formatArea(site.remainingBuildingAreaSqm)}
                </Cell>
                <Cell width={138}>{formatPercent(site.utilizationPct)} used</Cell>
              </>,
              <>
                <Cell width={245}>Parking / basement floors</Cell>
                <Cell width={140}>
                  {site.parkingFloorCount} / {site.basementFloorCount}
                </Cell>
                <Cell width={138}>Excluded from allowance</Cell>
              </>,
              <>
                <Cell width={245}>Accessible parking spaces</Cell>
                <Cell width={140}>
                  {report.accessibility.accessibleParkingSpaces} of{" "}
                  {report.accessibility.parkingSpaces}
                </Cell>
                <Cell width={138}>
                  Guide:{" "}
                  {report.accessibility.recommendedAccessibleParkingSpaces}
                </Cell>
              </>,
              ...(report.building.site.externalOxygenTank
                ? [
                    <>
                      <Cell width={245}>External oxygen tank</Cell>
                      <Cell width={140}>
                        {report.building.site.externalOxygenTank.volumeL.toLocaleString(
                          "en-US",
                        )}{" "}
                        L
                      </Cell>
                      <Cell width={138}>
                        {formatArea(
                          report.building.site.externalOxygenTank.areaSqm,
                        )}{" "}
                        compound
                      </Cell>
                    </>,
                  ]
                : []),
            ]}
          />
          {site.isOverBuildingArea ? (
            <View style={styles.critBox}>
              <Text>
                Building area exceeds the total allowed area by{" "}
                {formatArea(site.overBuildingAreaSqm)}.
              </Text>
            </View>
          ) : null}
          {site.floorsOverFootprintCount > 0 ? (
            <View style={styles.warnBox}>
              <Text>
                {site.floorsOverFootprintCount} ground/upper floor(s) exceed
                the Foot Print area. Check floor layout areas before issue.
              </Text>
            </View>
          ) : null}
          {site.floorsOverLandAreaCount > 0 ? (
            <View style={styles.warnBox}>
              <Text>
                {site.floorsOverLandAreaCount} parking or basement floor(s)
                exceed the land area by {formatArea(site.overLandAreaSqm)}.
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>3. Floor schedule</Text>
          <DataTablePdf
            columns={[
              { width: 118, children: "Floor" },
              { width: 48, children: "Level" },
              { width: 64, children: "Kind" },
              { width: 78, align: "right", children: "Layout area" },
              { width: 78, align: "right", children: "Net rooms" },
              { width: 48, align: "right", children: "Rooms" },
              { width: 89, align: "right", children: "Parking" },
            ]}
            rows={report.floors.map((floor) => (
              <>
                <Cell width={118} bold>
                  {floor.name}
                </Cell>
                <Cell width={48}>{floor.level}</Cell>
                <Cell width={64}>{floor.kind}</Cell>
                <Cell width={78} align="right">
                  {formatArea(floor.grossAreaSqm)}
                </Cell>
                <Cell width={78} align="right">
                  {formatArea(floor.netRoomAreaSqm)}
                </Cell>
                <Cell width={48} align="right">
                  {floor.roomCount}
                </Cell>
                <Cell width={89} align="right">
                  {floor.parkingSpaces !== null ? floor.parkingSpaces : "-"}
                </Cell>
              </>
            ))}
            emptyText="No floors have been added."
          />

          {report.floors.some((floor) => floor.nonRoomAreas.length > 0) ? (
            <>
              <Text style={styles.subTitle}>Defined non-room areas</Text>
              <DataTablePdf
                columns={[
                  { width: 150, children: "Floor" },
                  { width: 230, children: "Area type" },
                  { width: 143, align: "right", children: "Area" },
                ]}
                rows={report.floors.flatMap((floor) =>
                  floor.nonRoomAreas.map((line) => (
                    <>
                      <Cell width={150}>{floor.name}</Cell>
                      <Cell width={230}>{line.label}</Cell>
                      <Cell width={143} align="right">
                        {formatArea(line.areaSqm)}
                      </Cell>
                    </>
                  )),
                )}
              />
            </>
          ) : null}
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>
            4. Room schedule ({report.rooms.length})
          </Text>
          <DataTablePdf
            columns={[
              { width: 95, children: "Floor" },
              { width: 118, children: "Room" },
              { width: 108, children: "Category / template" },
              { width: 52, align: "right", children: "Area" },
              { width: 48, align: "right", children: "Beds" },
              { width: 38, align: "right", children: "Seats" },
              { width: 64, children: "Bathroom" },
            ]}
            rows={roomRows.map(({ floor, room }) => (
              <>
                <Cell width={95}>{floor.name}</Cell>
                <Cell width={118} bold>
                  {room.name}
                </Cell>
                <Cell width={108}>{roomCategory(room.category)}</Cell>
                <Cell width={52} align="right">
                  {formatArea(room.areaSqm)}
                </Cell>
                <Cell width={48} align="right">
                  {room.bedCount}
                </Cell>
                <Cell width={38} align="right">
                  {room.studentSeats}
                </Cell>
                <Cell width={64}>{bathLabel(room.bathroomType)}</Cell>
              </>
            ))}
            emptyText="No rooms have been placed."
          />
          <Text style={styles.muted}>
            Detailed fit-out, services, area checks and accessibility flags for
            every room follow in the room detail appendix.
          </Text>
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>
            5. Room detail appendix
          </Text>
          {report.rooms.length === 0 ? (
            <Text style={styles.muted}>
              No rooms are placed in this saved plan.
            </Text>
          ) : (
            report.floors.flatMap((floor) =>
              floor.rooms.map((room) => (
                <View
                  key={`${floor.id}-${room.id}`}
                  style={styles.roomCard}
                >
                  <View style={styles.roomHeader}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.roomName}>{en(room.name)}</Text>
                      <Text style={styles.roomMeta}>
                        {en(floor.name)} · {en(roomCategory(room.category))} ·{" "}
                        {en(room.templateName)}
                      </Text>
                    </View>
                    <Text style={styles.bold}>
                      {en(formatArea(room.areaSqm))}
                    </Text>
                  </View>

                  <View style={styles.roomGrid}>
                    <View style={styles.roomGridItem}>
                      <Text style={styles.roomGridLabel}>Capacity</Text>
                      <Text style={styles.roomGridValue}>
                        {room.bedCount > 0
                          ? `${room.bedCount} ${room.bedCount === 1 ? "bed" : "beds"}${room.bedClassName ? ` (${room.bedClassName})` : ""}`
                          : room.studentSeats > 0
                            ? `${room.studentSeats} ${room.studentSeats === 1 ? "seat" : "seats"}`
                            : "No beds or seats"}
                      </Text>
                    </View>
                    <View style={styles.roomGridItem}>
                      <Text style={styles.roomGridLabel}>Bathroom</Text>
                      <Text style={styles.roomGridValue}>
                        {bathLabel(room.bathroomType)}
                        {room.accessibleBathroom ? " · accessible" : ""}
                      </Text>
                    </View>
                    <View style={styles.roomGridItem}>
                      <Text style={styles.roomGridLabel}>Accessibility</Text>
                      <Text style={styles.roomGridValue}>
                        {room.accessible ? "Room accessible" : "Not marked accessible"}
                      </Text>
                    </View>
                    <View style={styles.roomGridItem}>
                      <Text style={styles.roomGridLabel}>Staffing department</Text>
                      <Text style={styles.roomGridValue}>
                        {room.staffingDepartmentName ?? "Unassigned"}
                      </Text>
                    </View>
                    {room.oxygenTankVolumeL !== null ? (
                      <View style={styles.roomGridItem}>
                        <Text style={styles.roomGridLabel}>Oxygen tank</Text>
                        <Text style={styles.roomGridValue}>
                          {room.oxygenTankVolumeL.toLocaleString("en-US")} L
                        </Text>
                      </View>
                    ) : null}
                    {room.areaAssessment ? (
                      <View style={styles.roomGridItem}>
                        <Text style={styles.roomGridLabel}>Area check</Text>
                        <Text style={styles.roomGridValue}>
                          {room.areaAssessment.status === "below-minimum"
                            ? `Below ${formatArea(room.areaAssessment.minimumAreaSqm)} minimum`
                            : room.areaAssessment.status === "above-recommended"
                              ? `Above ${formatArea(room.areaAssessment.recommendedAreaSqm)} recommended`
                              : `Meets ${formatArea(room.areaAssessment.minimumAreaSqm)} minimum`}
                        </Text>
                      </View>
                    ) : null}
                    {room.design ? (
                      <View style={styles.roomGridItem}>
                        <Text style={styles.roomGridLabel}>iHFG prompts</Text>
                        <Text style={styles.roomGridValue}>
                          {room.design.requirementCount} lines ·{" "}
                          {room.design.criticalCount} critical ·{" "}
                          {room.design.isMapped ? "mapped" : "unmapped"}
                        </Text>
                      </View>
                    ) : null}
                    {room.ipc ? (
                      <View style={styles.roomGridItem}>
                        <Text style={styles.roomGridLabel}>IPC measures</Text>
                        <Text style={styles.roomGridValue}>
                          {room.ipc.measureCount} lines · {room.ipc.domainCount}{" "}
                          domains
                          {room.ipc.isHighRisk ? " · high-risk room" : ""}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.roomListLabel}>
                    Assets ({room.assets.reduce((total, asset) => total + asset.quantity, 0)} quantities)
                  </Text>
                  {room.assets.length === 0 ? (
                    <Text style={styles.roomListLine}>No assets added.</Text>
                  ) : (
                    room.assets.map((asset, index) => (
                      <Text key={index} style={styles.roomListLine}>
                        {asset.quantity} x {en(asset.name)} (
                        {en(assetCategoryLabels[asset.category])},{" "}
                        {en(assetPriorityLabels[asset.priority])}) -{" "}
                        {en(formatCurrency(asset.extendedCostCents))}
                      </Text>
                    ))
                  )}

                  {report.serviceSummary ? (
                    <>
                      <Text style={styles.roomListLabel}>
                        Services ({room.services.length})
                      </Text>
                      {room.services.length === 0 ? (
                        <Text style={styles.roomListLine}>
                          No services assigned.
                        </Text>
                      ) : (
                        room.services.map((service, index) => (
                          <Text key={index} style={styles.roomListLine}>
                            {en(service.name)} - {en(service.department)} -{" "}
                            {service.priceStatus === "Priced" &&
                            service.chargeAmountEgp !== null
                              ? en(formatEgpPdf(service.chargeAmountEgp))
                              : en(service.priceStatus)}
                            {service.durationMinutes
                              ? ` - ${en(formatDuration(service.durationMinutes))}`
                              : ""}
                          </Text>
                        ))
                      )}
                    </>
                  ) : null}
                </View>
              )),
            )
          )}
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>6. Staffing and HR</Text>
          <Text style={styles.paragraph}>
            The plan includes {report.staffing.departmentCount} staffing{" "}
            {report.staffing.departmentCount === 1
              ? "department"
              : "departments"}
            , {report.staffing.roleCount} roles and {report.staffing.lineCount}{" "}
            shift lines. Total headcount is{" "}
            {report.staffing.totalHeadcount} (
            {report.staffing.medicalHeadcount} medical,{" "}
            {report.staffing.nonMedicalHeadcount} non-medical or academic) with{" "}
            {report.staffing.totalFte.toFixed(2)} FTE based on 48 hours per
            week.{" "}
            {report.staffing.unassignedRoomCount > 0
              ? `${report.staffing.unassignedRoomCount} room(s) have no staffing department.`
              : "Every room is mapped to a staffing department."}
          </Text>
          <DataTablePdf
            columns={[
              { width: 196, children: "Department" },
              { width: 92, children: "Type" },
              { width: 86, children: "Included by" },
              { width: 42, align: "right", children: "Rooms" },
              { width: 52, align: "right", children: "Staff" },
              { width: 55, align: "right", children: "FTE" },
            ]}
            rows={report.staffing.departments.map((department) => (
              <>
                <Cell width={196} bold>
                  {department.departmentName}
                  {department.hasOverrides ? " *" : ""}
                </Cell>
                <Cell width={92}>{department.departmentType}</Cell>
                <Cell width={86}>
                  {department.isManuallyIncluded
                    ? department.roomCount > 0
                      ? "Rooms + manual"
                      : "Manual"
                    : "Rooms"}
                </Cell>
                <Cell width={42} align="right">
                  {department.roomCount}
                </Cell>
                <Cell width={52} align="right">
                  {department.headcount}
                </Cell>
                <Cell width={55} align="right">
                  {department.fte.toFixed(2)}
                </Cell>
              </>
            ))}
            emptyText="No staffing departments are included."
          />
          <Text style={styles.muted}>
            * Department includes one or more per-line staff count overrides.
            &quot;Included by&quot; shows whether rooms select the department,
            it was added manually, or both.
          </Text>
          {report.staffing.unassignedRooms.length > 0 ? (
            <Text style={[styles.paragraph, { color: WARN_INK, marginTop: 6 }]}>
              Unassigned rooms:{" "}
              {en(
                report.staffing.unassignedRooms
                  .map((room) => `${room.roomName} (${room.floorName})`)
                  .join(", "),
              )}
            </Text>
          ) : null}

          {report.staffing.departments.map((department) => (
            <View
              key={department.departmentId}
              style={{ marginTop: 10 }}
              minPresenceAhead={70}
            >
              <Text style={styles.subTitle}>
                {en(department.departmentName)}
                {department.isManuallyIncluded
                  ? " (included manually)"
                  : ""}
                {department.hasOverrides ? " (edited from baseline)" : ""}
              </Text>
              <Text style={styles.staffingMeta}>
                {en(
                  `${department.headcount} staff · ${department.fte.toFixed(2)} FTE · ${
                    Math.round(department.weeklyHours * 10) / 10
                  } h/week${
                    department.medicalHeadcount > 0
                      ? ` · ${department.medicalHeadcount} medical / ${department.nonMedicalHeadcount} non-medical`
                      : ""
                  }`,
                )}
              </Text>
              <Text style={styles.staffingRooms}>
                {department.rooms.length > 0
                  ? en(
                      `Included rooms: ${department.rooms
                        .map((room) => `${room.roomName} (${room.floorName})`)
                        .join(", ")}`,
                    )
                  : en(
                      "Included rooms: none — included manually without rooms.",
                    )}
              </Text>
              <DataTablePdf
                columns={[
                  { width: 140, children: "Role" },
                  { width: 132, children: "Shift / line" },
                  { width: 56, children: "Type" },
                  { width: 40, align: "right", children: "Staff" },
                  { width: 51, align: "right", children: "Weekly hrs" },
                  { width: 44, align: "right", children: "FTE" },
                  { width: 60, align: "right", children: "Override" },
                ]}
                rows={department.roles.flatMap((role) =>
                  role.lines.map((line) => (
                    <>
                      <Cell width={140}>{role.roleName}</Cell>
                      <Cell width={132}>
                        {line.shiftLabel} ({line.employmentType})
                      </Cell>
                      <Cell width={56}>{role.staffType}</Cell>
                      <Cell width={40} align="right">
                        {line.staffCount}
                      </Cell>
                      <Cell width={51} align="right">
                        {Math.round(line.weeklyHours * 10) / 10}
                      </Cell>
                      <Cell width={44} align="right">
                        {line.fte.toFixed(2)}
                      </Cell>
                      <Cell width={60} align="right">
                        {line.isOverridden
                          ? `Baseline ${line.baselineStaffCount}`
                          : "-"}
                      </Cell>
                    </>
                  )),
                )}
                emptyText="No baseline staffing lines for this department."
              />
            </View>
          ))}
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>7. Bill of materials</Text>
          <Text style={styles.paragraph}>
            {report.billOfMaterials.length} item lines ·{" "}
            {summary.assetQuantity} total quantities · preliminary estimated
            cost {formatCurrency(totalAssetCost)}. Unit prices are preliminary
            catalogue estimates and are not quotations.
          </Text>
          <DataTablePdf
            columns={[
              { width: 167, children: "Item" },
              { width: 91, children: "Category" },
              { width: 63, children: "Priority" },
              { width: 40, align: "right", children: "Qty" },
              { width: 38, align: "right", children: "Rooms" },
              { width: 57, align: "right", children: "Unit" },
              { width: 67, align: "right", children: "Extended" },
            ]}
            rows={report.billOfMaterials.map((row) => (
              <>
                <Cell width={167} bold>
                  {row.asset.name}
                </Cell>
                <Cell width={91}>
                  {assetCategoryLabels[row.asset.category]}
                </Cell>
                <Cell width={63}>{assetPriorityLabels[row.priority]}</Cell>
                <Cell width={40} align="right">
                  {row.quantity}
                </Cell>
                <Cell width={38} align="right">
                  {row.roomCount}
                </Cell>
                <Cell width={57} align="right">
                  {formatCurrency(row.asset.unitCostCents)}
                </Cell>
                <Cell width={67} align="right">
                  {formatCurrency(row.extendedCostCents)}
                </Cell>
              </>
            ))}
            emptyText="No assets have been added."
          />
          <Text style={[styles.paragraph, styles.bold, { textAlign: "right" }]}>
            Preliminary total: {en(formatCurrency(totalAssetCost))}
          </Text>
        </View>

        {report.serviceSummary && servicesNumber !== null ? (
          <View style={styles.section} minPresenceAhead={140}>
            <Text style={accentSectionTitle}>
              {servicesNumber}. Healthcare services
            </Text>
            <Text style={styles.paragraph}>
              {report.serviceSummary.serviceCount} service lines across{" "}
              {report.serviceSummary.distinctServices} distinct services (
              {report.serviceSummary.clinicalServiceCount} clinical). Priced
              charges total {formatEgpPdf(report.serviceSummary.chargeEgp)};
              {" "}
              {report.serviceSummary.unpricedServiceCount} lines are unpriced
              and {report.serviceSummary.notBillableServiceCount} are not
              billable. Total service duration is{" "}
              {formatDuration(report.serviceSummary.totalDurationMinutes)}.
            </Text>
            <DataTablePdf
              columns={[
                { width: 158, children: "Service" },
                { width: 118, children: "Department" },
                { width: 98, children: "Category" },
                { width: 38, align: "right", children: "Rooms" },
                { width: 53, align: "right", children: "Duration" },
                { width: 58, align: "right", children: "Charge" },
              ]}
              rows={report.serviceSchedule.map((row) => (
                <>
                  <Cell width={158} bold>
                    {row.service.name}
                  </Cell>
                  <Cell width={118}>{row.service.department}</Cell>
                  <Cell width={98}>{row.service.category}</Cell>
                  <Cell width={38} align="right">
                    {row.roomCount}
                  </Cell>
                  <Cell width={53} align="right">
                    {formatDuration(row.durationMinutes)}
                  </Cell>
                  <Cell width={58} align="right">
                    {row.service.priceStatus === "Priced"
                      ? formatEgpPdf(row.chargeEgp)
                      : row.service.priceStatus}
                  </Cell>
                </>
              ))}
              emptyText="No services have been added to rooms."
            />
          </View>
        ) : null}

        {designNumber !== null ? (
          <View style={styles.section} minPresenceAhead={140}>
            <Text style={accentSectionTitle}>
              {designNumber}. Design requirements, GAHAR-EgyCode &amp;
              infection control
            </Text>
            {report.designRequirements ? (
              <>
                <Text style={styles.subTitle}>iHFG design requirements</Text>
                <Text style={styles.paragraph}>
                  {report.designRequirements.resolvedRequirementCount} resolved
                  requirement lines across{" "}
                  {report.designRequirements.coveredRoomCount} rooms,{" "}
                  {report.designRequirements.criticalCount} critical
                  (Mandatory), {report.designRequirements.priority1Count}{" "}
                  Priority 1 and {report.designRequirements.priority2Count}{" "}
                  Priority 2. {report.designRequirements.unmappedRoomCount}{" "}
                  room(s) are unmapped to an iHFG room data sheet;{" "}
                  {report.designRequirements.areaBelowMinimumCount} room(s)
                  are below their minimum area and{" "}
                  {report.designRequirements.areaAboveRecommendedCount} are
                  above the recommended area (informational).
                </Text>
                <DataTablePdf
                  columns={[
                    { width: 250, children: "Design section" },
                    { width: 136, align: "right", children: "Requirement lines" },
                    { width: 137, align: "right", children: "Rooms covered" },
                  ]}
                  rows={report.designRequirements.sections.map((section) => (
                    <>
                      <Cell width={250}>{section.section}</Cell>
                      <Cell width={136} align="right">
                        {section.requirementCount}
                      </Cell>
                      <Cell width={137} align="right">
                        {section.roomCount}
                      </Cell>
                    </>
                  ))}
                />
                {report.designRequirements.areaBelowMinimumCount > 0 ? (
                  <View style={styles.critBox}>
                    <Text style={styles.bold}>Rooms below minimum area</Text>
                    {report.designRequirements.rooms
                      .filter((room) => room.areaStatus === "below-minimum")
                      .map((room) => (
                        <Text key={room.roomId} style={{ marginTop: 2 }}>
                          {en(room.roomName)}: {en(formatArea(room.areaSqm))} vs{" "}
                          {en(formatArea(room.minimumAreaSqm))} minimum
                        </Text>
                      ))}
                  </View>
                ) : null}
                <Text style={styles.muted}>
                  {en(content.designRequirementDisclaimer)}
                </Text>
              </>
            ) : null}

            {egyCode ? (
              <>
                <Text style={styles.subTitle}>
                  GAHAR-EgyCode room reference
                </Text>
                <Text style={styles.paragraph}>
                  {egyCode.mappedRoomCount} of {egyCode.roomCount} rooms have a
                  GAHAR-EgyCode row ({egyCode.directCount} direct,{" "}
                  {egyCode.partialCount} partial, {egyCode.notFoundCount} not
                  found); {egyCode.belowMinimumCount} room(s) are below the
                  resolved Egyptian code minimum area and{" "}
                  {egyCode.referenceOnlyCount} use a reference-only basis. The
                  reference also carries {egyCode.newRoomCount} code-proposed
                  new room types, {egyCode.generalRuleCount} general rules and{" "}
                  {egyCode.finishCount} finish criteria.
                </Text>
                <DataTablePdf
                  columns={[
                    { width: 180, children: "Room" },
                    { width: 80, children: "Match" },
                    { width: 70, align: "right", children: "Area" },
                    { width: 85, align: "right", children: "Code minimum" },
                    { width: 108, children: "Code status" },
                  ]}
                  rows={egyCode.rooms.map((room) => (
                    <>
                      <Cell width={180} bold>
                        {room.roomName}
                      </Cell>
                      <Cell width={80}>
                        {room.matchType
                          ? egyCodeMatchTypeLabels[room.matchType]
                          : "No row"}
                      </Cell>
                      <Cell width={70} align="right">
                        {formatArea(room.area.areaSqm)}
                      </Cell>
                      <Cell width={85} align="right">
                        {room.area.minimumAreaSqm !== undefined
                          ? formatArea(room.area.minimumAreaSqm)
                          : "—"}
                      </Cell>
                      <Cell width={108}>
                        {egyCodeAreaStatusLabels[room.area.status]}
                      </Cell>
                    </>
                  ))}
                  emptyText="No rooms have been added to the plan."
                />
                {egyCode.belowMinimumCount > 0 ? (
                  <View style={styles.critBox}>
                    <Text style={styles.bold}>
                      Rooms below GAHAR-EgyCode minimum area
                    </Text>
                    {egyCode.rooms
                      .filter((room) => room.area.status === "below-minimum")
                      .map((room) => (
                        <Text key={room.roomId} style={{ marginTop: 2 }}>
                          {en(room.roomName)}: {en(formatArea(room.area.areaSqm))}{" "}
                          vs{" "}
                          {room.area.minimumAreaSqm !== undefined
                            ? en(formatArea(room.area.minimumAreaSqm))
                            : "—"}{" "}
                          minimum
                        </Text>
                      ))}
                  </View>
                ) : null}
                <Text style={styles.muted}>
                  {en(content.egyCodeDisclaimer)}
                </Text>
              </>
            ) : null}

            {report.infectionControl ? (
              <>
                <Text style={styles.subTitle}>
                  Infection prevention and control
                </Text>
                <Text style={styles.paragraph}>
                  {report.infectionControl.coveredRoomCount} of{" "}
                  {report.infectionControl.roomCount} rooms have resolved IPC
                  measures: {report.infectionControl.resolvedMeasureCount}{" "}
                  measure lines ({report.infectionControl.distinctMeasureCount}{" "}
                  distinct, {report.infectionControl.domainCount} domains).{" "}
                  {report.infectionControl.highRiskRoomCount} room(s) are
                  high-risk;{" "}
                  {report.infectionControl.highRiskRoomsBelowTarget} are below
                  the target or lack design, operational or verification
                  content. {report.infectionControl.missingIpcRoomCount}{" "}
                  room(s) have no IPC measures.
                </Text>
                <DataTablePdf
                  columns={[
                    { width: 260, children: "IPC domain" },
                    { width: 131, align: "right", children: "Measure lines" },
                    { width: 132, align: "right", children: "Rooms" },
                  ]}
                  rows={report.infectionControl.domains
                    .filter((domain) => domain.measureCount > 0)
                    .map((domain) => (
                      <>
                        <Cell width={260}>{domain.domain}</Cell>
                        <Cell width={131} align="right">
                          {domain.measureCount}
                        </Cell>
                        <Cell width={132} align="right">
                          {domain.roomCount}
                        </Cell>
                      </>
                    ))}
                />
                <Text style={styles.muted}>
                  {en(content.infectionControlDisclaimer)}
                </Text>
              </>
            ) : null}
          </View>
        ) : null}

        {report.universityCoverage && universityNumber !== null ? (
          <View style={styles.section} minPresenceAhead={140}>
            <Text style={accentSectionTitle}>
              {universityNumber}. University programme coverage
            </Text>
            <Text style={styles.paragraph}>
              {report.universityCoverage.selectedProgramCount} of{" "}
              {report.universityCoverage.programCount} programmes are selected.
              {report.universityCoverage.selectedProgramCount === 0
                ? " Select programmes in the planner to check required room coverage."
                : report.universityCoverage.missingRoomCount > 0
                  ? ` ${report.universityCoverage.missingRoomCount} required room line(s) are still missing.`
                  : " All required room lines for selected programmes are covered."}
            </Text>
            <DataTablePdf
              columns={[
                { width: 180, children: "Programme" },
                { width: 60, align: "right", children: "Required" },
                { width: 60, align: "right", children: "Covered" },
                { width: 223, children: "Missing rooms" },
              ]}
              rows={report.universityCoverage.programs
                .filter((program) => program.isSelected)
                .map((program) => (
                  <>
                    <Cell width={180} bold>
                      {program.programName}
                    </Cell>
                    <Cell width={60} align="right">
                      {program.requiredRoomCount}
                    </Cell>
                    <Cell width={60} align="right">
                      {program.coveredRoomCount}
                    </Cell>
                    <Cell width={223}>
                      {program.missingRooms.length === 0
                        ? "-"
                        : program.missingRooms
                            .map(
                              (room) =>
                                `${room.templateName} (${room.placedQuantity}/${room.requiredQuantity})`,
                            )
                            .join("; ")}
                    </Cell>
                  </>
                ))}
              emptyText="No university programmes are selected."
            />
          </View>
        ) : null}

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>
            {accessibilityNumber}. Bathrooms &amp; accessibility
          </Text>
          <View style={styles.metricRow}>
            <MetricCard
              label="Rooms with bathroom"
              value={report.accessibility.roomsWithBathroomCount}
              detail={`${report.accessibility.ensuiteRoomCount} ensuite, ${report.accessibility.roomsWithoutBathroomCount} without`}
            />
            <MetricCard
              label="Accessible rooms"
              value={report.accessibility.accessibleRoomCount}
            />
            <MetricCard
              label="Accessible bathrooms"
              value={report.accessibility.accessibleBathroomCount}
              detail={`${report.accessibility.accessibleRestroomBlockCount} accessible restroom blocks`}
            />
            <MetricCard
              label="Accessible parking"
              value={report.accessibility.accessibleParkingSpaces}
              detail={`Guide ${report.accessibility.recommendedAccessibleParkingSpaces} for ${report.accessibility.parkingSpaces} spaces`}
            />
          </View>
          {report.accessibility.checks.map((check) => (
            <View key={check.id} style={styles.checkRow} wrap={false}>
              <View style={{ width: 145, paddingRight: 6 }}>
                <Text style={styles.checkLabel}>{en(check.label)}</Text>
                <StatusBadge
                  tone={
                    check.status === "ok"
                      ? "good"
                      : check.status === "attention"
                        ? "crit"
                        : "warn"
                  }
                >
                  {check.status === "ok"
                    ? "OK"
                    : check.status === "attention"
                      ? "Attention"
                      : "Recommend"}
                </StatusBadge>
              </View>
              <Text style={styles.checkDetail}>{en(check.detail)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section} minPresenceAhead={140}>
          <Text style={accentSectionTitle}>
            {actionNumber}. Plan of action
          </Text>
          {report.actionFlow.nodes.length === 0 ? (
            <Text style={styles.muted}>
              No plan-of-action steps have been added.
            </Text>
          ) : (
            <>
              <Text style={styles.subTitle}>Steps and shapes</Text>
              {report.actionFlow.nodes.map((node, index) => (
                <Text key={node.id} style={styles.listItem}>
                  <Text style={accentStepNumber}>{index + 1}. </Text>
                  [{en(node.kindLabel)}] {en(node.text)}
                </Text>
              ))}
              <Text style={styles.subTitle}>Connections</Text>
              {report.actionFlow.edges.length === 0 ? (
                <Text style={styles.muted}>
                  No arrows connect the steps yet.
                </Text>
              ) : (
                report.actionFlow.edges.map((edge) => (
                  <Text key={edge.id} style={styles.listItem}>
                    {en(edge.fromText)} -&gt; {en(edge.toText)}
                    {edge.label ? ` (${en(edge.label)})` : ""}
                  </Text>
                ))
              )}
            </>
          )}
          <View style={styles.infoBox}>
            <Text style={styles.bold}>About this export</Text>
            <Text style={{ marginTop: 2 }}>
              This PDF is generated from the latest saved database revision of
              the plan at export time. {en(content.actionPlan.hint)}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderPlanPdf(
  report: PlanReport,
  meta: PlannerPlanMeta,
): Promise<Uint8Array> {
  const buffer = await renderToBuffer(
    <PlanPdfDocument report={report} meta={meta} />,
  );
  return new Uint8Array(buffer);
}
