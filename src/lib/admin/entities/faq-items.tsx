import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import { FAQ_CATEGORY_OPTIONS } from "@/lib/planning-faq";
import { prisma } from "@/lib/db";

import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type FaqRow = Prisma.FaqItemGetPayload<Record<string, never>>;

const fields: AdminField[] = [
  {
    name: "question",
    label: "Question",
    type: "text",
    required: true,
    maxLength: 240,
    group: "Content",
  },
  {
    name: "answer",
    label: "Answer",
    type: "textarea",
    required: true,
    rows: 5,
    maxLength: 2_000,
    group: "Content",
    help: "Keep answers short and target-oriented. Line breaks are preserved on the support page.",
  },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    options: FAQ_CATEGORY_OPTIONS,
    group: "Grouping",
    help: "Categories are shown in planning-process order on /support.",
  },
  {
    name: "sortOrder",
    label: "Sort order",
    type: "integer",
    required: true,
    min: 0,
    max: 100_000,
    half: true,
    group: "Grouping",
  },
  {
    name: "isPublished",
    label: "Published on /support",
    type: "boolean",
    group: "Grouping",
    help: "Unpublish to hide this item without deleting it.",
  },
];

function excerpt(value: string, length = 110): string {
  return value.length > length ? `${value.slice(0, length - 1)}…` : value;
}

function toFormValues(row: FaqRow): AdminFormValues {
  return {
    question: row.question,
    answer: row.answer,
    category: row.category,
    sortOrder: String(row.sortOrder),
    isPublished: row.isPublished,
  };
}

export const faqItemsEntity: AdminEntity = {
  key: "faq-items",
  label: "FAQ",
  singular: "FAQ item",
  group: "Public site",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  searchPlaceholder: "Search questions, answers or categories",
  note: "Published items appear in the public /support FAQ grouped by category. Starter rows are seeded only when the table is empty, so edits and deletions survive a re-seed.",
  defaults: {
    category: "Getting started",
    sortOrder: "0",
    isPublished: true,
  },
  columns: [
    {
      key: "question",
      label: "Question",
      cell: (row) => {
        const item = row as unknown as FaqRow;
        return (
          <div className="min-w-64">
            <p className="font-medium text-foreground">{item.question}</p>
            <p className="text-xs text-muted-foreground">
              {excerpt(item.answer)}
            </p>
          </div>
        );
      },
    },
    {
      key: "category",
      label: "Category",
      cell: (row) => (row as unknown as FaqRow).category,
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as FaqRow).sortOrder,
    },
    {
      key: "isPublished",
      label: "Status",
      cell: (row) => {
        const published = (row as unknown as FaqRow).isPublished;
        return (
          <Badge variant={published ? "good" : "neutral"}>
            {published ? "Published" : "Hidden"}
          </Badge>
        );
      },
    },
  ],
  loadFields: async () => fields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    {
      name: "category",
      label: "Category",
      options: FAQ_CATEGORY_OPTIONS,
    },
    {
      name: "published",
      label: "Status",
      options: [
        { value: "true", label: "Published" },
        { value: "false", label: "Hidden" },
      ],
    },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.FaqItemWhereInput = {};

    if (q) {
      where.OR = [
        { question: { contains: q, mode: "insensitive" } },
        { answer: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.category) {
      where.category = filters.category;
    }

    if (filters.published === "true") {
      where.isPublished = true;
    } else if (filters.published === "false") {
      where.isPublished = false;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.faqItem.findMany({
        where,
        orderBy: [{ sortOrder: "asc" }, { question: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.faqItem.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.faqItem.findUnique({ where: { id } });
    return row ? toFormValues(row) : null;
  },
  create: async (values: AdminValues) => {
    const row = await prisma.faqItem.create({
      data: {
        question: String(values.question),
        answer: String(values.answer),
        category: String(values.category),
        sortOrder: Number(values.sortOrder ?? 0),
        isPublished: Boolean(values.isPublished),
      },
      select: { id: true },
    });
    return row.id;
  },
  update: async (id, values: AdminValues) => {
    await prisma.faqItem.update({
      where: { id },
      data: {
        question: String(values.question),
        answer: String(values.answer),
        category: String(values.category),
        sortOrder: Number(values.sortOrder ?? 0),
        isPublished: Boolean(values.isPublished),
      },
    });
    return id;
  },
  remove: async (id) => {
    await prisma.faqItem.delete({ where: { id } });
    return ["faq"];
  },
  cacheTags: () => ["faq"],
};
