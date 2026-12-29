import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  supportPlannerAreaOptions,
  supportRequestPlannerAreaLabels,
  supportRequestStatusLabels,
  supportRequestStatusOptions,
  supportRequestTypeLabels,
  supportRequestTypeOptions,
} from "@/lib/support-request";
import { prisma } from "@/lib/db";

import type {
  AdminAttachment,
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type SupportRequestRow = Prisma.SupportRequestGetPayload<{
  include: {
    attachments: {
      select: {
        id: true;
        fileName: true;
        mimeType: true;
        sizeBytes: true;
      };
    };
  };
}>;

const statusVariants: Record<
  string,
  "brand" | "neutral" | "good" | "warn" | "crit"
> = {
  new: "brand",
  "in-review": "warn",
  approved: "good",
  closed: "neutral",
};

const fields: AdminField[] = [
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: supportRequestStatusOptions.map((option) => ({ ...option })),
    group: "Triage",
    help: "Use Approved when the team agrees to make the change in the admin dashboard.",
  },
  { name: "name", label: "Name", type: "text", readOnly: true, group: "Request" },
  { name: "email", label: "Email", type: "text", readOnly: true, group: "Request" },
  { name: "facility", label: "Facility", type: "text", readOnly: true, group: "Request" },
  {
    name: "plannerArea",
    label: "Planner area",
    type: "text",
    readOnly: true,
    group: "Request",
  },
  {
    name: "requestType",
    label: "Request type",
    type: "text",
    readOnly: true,
    group: "Request",
  },
  { name: "subject", label: "Subject", type: "text", readOnly: true, group: "Request" },
  { name: "message", label: "Details", type: "textarea", readOnly: true, group: "Request" },
  { name: "createdAt", label: "Received", type: "text", readOnly: true, group: "Request" },
  {
    name: "attachments",
    label: "Screenshots",
    type: "attachments",
    readOnly: true,
    group: "Screenshots",
    help: "Screenshots are stored in the database and served only to admin accounts through a protected route.",
  },
];

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(value);
}

function excerpt(value: string, length = 90): string {
  return value.length > length ? `${value.slice(0, length - 1)}…` : value;
}

function toFormValues(row: SupportRequestRow): AdminFormValues {
  const attachments: AdminAttachment[] = row.attachments.map((attachment) => ({
    id: attachment.id,
    fileName: attachment.fileName,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
  }));

  return {
    status: row.status,
    name: row.name,
    email: row.email,
    facility: row.facility ?? "—",
    plannerArea:
      supportRequestPlannerAreaLabels[row.plannerArea] ?? row.plannerArea,
    requestType: supportRequestTypeLabels[row.requestType] ?? row.requestType,
    subject: row.subject,
    message: row.message,
    createdAt: formatDate(row.createdAt),
    attachments,
  };
}

const attachmentSelect = {
  id: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
} as const;

export const supportRequestsEntity: AdminEntity = {
  key: "support-requests",
  label: "Support requests",
  singular: "support request",
  group: "Inbox",
  idField: "id",
  allowCreate: false,
  allowEdit: true,
  allowRemove: true,
  searchPlaceholder: "Search by name, email, subject or details",
  note: "Technical-support submissions are user data. They are never cached and never appear on a public page. Review the request, discuss it with the team and make any approved change in the admin dashboard; submitting a request does not edit planner data.",
  columns: [
    {
      key: "from",
      label: "From",
      cell: (row) => {
        const request = row as unknown as SupportRequestRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{request.name}</p>
            <p className="text-xs text-muted-foreground">{request.email}</p>
          </div>
        );
      },
    },
    {
      key: "requestType",
      label: "Request",
      cell: (row) => {
        const request = row as unknown as SupportRequestRow;
        return (
          <div className="min-w-40">
            <p className="text-sm text-foreground">
              {supportRequestTypeLabels[request.requestType] ??
                request.requestType}
            </p>
            <p className="text-xs text-muted-foreground">
              {supportRequestPlannerAreaLabels[request.plannerArea] ??
                request.plannerArea}
            </p>
          </div>
        );
      },
    },
    {
      key: "subject",
      label: "Subject",
      cell: (row) => {
        const request = row as unknown as SupportRequestRow;
        return (
          <div className="min-w-56">
            <p className="text-sm font-medium text-foreground">
              {request.subject}
            </p>
            <p className="text-xs text-muted-foreground">
              {excerpt(request.message)}
            </p>
            {request.attachments.length > 0 ? (
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {request.attachments.length}{" "}
                {request.attachments.length === 1
                  ? "screenshot"
                  : "screenshots"}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      cell: (row) => {
        const status = (row as unknown as SupportRequestRow).status;
        return (
          <Badge variant={statusVariants[status] ?? "neutral"}>
            {supportRequestStatusLabels[status] ?? status}
          </Badge>
        );
      },
    },
    {
      key: "createdAt",
      label: "Received",
      align: "right",
      cell: (row) =>
        formatDate((row as unknown as SupportRequestRow).createdAt),
    },
  ],
  loadFields: async () => fields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    {
      name: "status",
      label: "Status",
      options: supportRequestStatusOptions.map((option) => ({ ...option })),
    },
    {
      name: "requestType",
      label: "Request type",
      options: supportRequestTypeOptions.map((option) => ({ ...option })),
    },
    {
      name: "plannerArea",
      label: "Planner area",
      options: supportPlannerAreaOptions.map((option) => ({ ...option })),
    },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.SupportRequestWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { facility: { contains: q, mode: "insensitive" } },
        { subject: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.requestType) {
      where.requestType = filters.requestType;
    }

    if (filters.plannerArea) {
      where.plannerArea = filters.plannerArea;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.supportRequest.findMany({
        where,
        include: {
          attachments: {
            select: attachmentSelect,
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.supportRequest.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.supportRequest.findUnique({
      where: { id },
      include: {
        attachments: {
          select: attachmentSelect,
          orderBy: { createdAt: "asc" },
        },
      },
    });
    return row ? toFormValues(row) : null;
  },
  update: async (id, values: AdminValues) => {
    await prisma.supportRequest.update({
      where: { id },
      data: { status: String(values.status) },
    });
    return id;
  },
  remove: async (id) => {
    await prisma.supportRequest.delete({ where: { id } });
    return [];
  },
  cacheTags: () => [],
};
