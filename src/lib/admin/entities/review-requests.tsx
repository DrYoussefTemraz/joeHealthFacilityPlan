import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import { reviewRequestTopics } from "@/lib/review-request";
import { prisma } from "@/lib/db";

import {
  reviewRequestStatusLabels,
  reviewRequestStatusOptions,
} from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type ReviewRequestRow = Prisma.ReviewRequestGetPayload<Record<string, never>>;

const statusVariants: Record<
  string,
  "brand" | "neutral" | "good" | "warn" | "crit"
> = {
  new: "brand",
  "in-review": "warn",
  closed: "good",
};

const fields: AdminField[] = [
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: reviewRequestStatusOptions,
    group: "Triage",
  },
  { name: "name", label: "Name", type: "text", readOnly: true, group: "Request" },
  { name: "email", label: "Email", type: "text", readOnly: true, group: "Request" },
  { name: "facility", label: "Facility", type: "text", readOnly: true, group: "Request" },
  { name: "topic", label: "Topic", type: "text", readOnly: true, group: "Request" },
  { name: "message", label: "Message", type: "textarea", readOnly: true, group: "Request" },
  { name: "createdAt", label: "Received", type: "text", readOnly: true, group: "Request" },
];

const topicLabels = new Map<string, string>(
  reviewRequestTopics.map((topic) => [topic.value, topic.label]),
);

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

function toFormValues(row: ReviewRequestRow): AdminFormValues {
  return {
    status: row.status,
    name: row.name,
    email: row.email,
    facility: row.facility ?? "—",
    topic: topicLabels.get(row.topic) ?? row.topic,
    message: row.message,
    createdAt: formatDate(row.createdAt),
  };
}

export const reviewRequestsEntity: AdminEntity = {
  key: "review-requests",
  label: "Review requests",
  singular: "review request",
  group: "Inbox",
  idField: "id",
  allowCreate: false,
  allowEdit: true,
  allowRemove: true,
  searchPlaceholder: "Search by name, email or message",
  note: "Contact-form submissions are user data. They are never cached and never appear on a public page.",
  columns: [
    {
      key: "name",
      label: "From",
      cell: (row) => {
        const request = row as unknown as ReviewRequestRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{request.name}</p>
            <p className="text-xs text-muted-foreground">{request.email}</p>
          </div>
        );
      },
    },
    {
      key: "topic",
      label: "Topic",
      cell: (row) => {
        const topic = (row as unknown as ReviewRequestRow).topic;
        return topicLabels.get(topic) ?? topic;
      },
    },
    {
      key: "message",
      label: "Message",
      cell: (row) => {
        const message = (row as unknown as ReviewRequestRow).message;
        return (
          <span className="text-muted-foreground">{excerpt(message)}</span>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      cell: (row) => {
        const status = (row as unknown as ReviewRequestRow).status;
        return (
          <Badge variant={statusVariants[status] ?? "neutral"}>
            {reviewRequestStatusLabels[status] ?? status}
          </Badge>
        );
      },
    },
    {
      key: "createdAt",
      label: "Received",
      align: "right",
      cell: (row) => formatDate((row as unknown as ReviewRequestRow).createdAt),
    },
  ],
  loadFields: async () => fields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "status", label: "Status", options: reviewRequestStatusOptions },
    {
      name: "topic",
      label: "Topic",
      options: reviewRequestTopics.map((topic) => ({
        value: topic.value,
        label: topic.label,
      })),
    },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.ReviewRequestWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
        { facility: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.topic) {
      where.topic = filters.topic;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.reviewRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.reviewRequest.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.reviewRequest.findUnique({ where: { id } });
    return row ? toFormValues(row) : null;
  },
  update: async (id, values: AdminValues) => {
    await prisma.reviewRequest.update({
      where: { id },
      data: { status: String(values.status) },
    });
    return id;
  },
  remove: async (id) => {
    await prisma.reviewRequest.delete({ where: { id } });
    return [];
  },
  cacheTags: () => [],
};
