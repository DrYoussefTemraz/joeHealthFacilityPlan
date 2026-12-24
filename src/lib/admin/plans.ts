import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import {
  getPlanRecordById,
  isPlannerPlanStatus,
  isPlannerVertical,
  toPlanMeta,
  toSavedPlan,
} from "@/lib/planner-plans";
import type {
  PlannerPlanMeta,
  PlannerVertical,
  SavedPlannerPlan,
} from "@/lib/types";

export type AdminPlanListParams = {
  q: string;
  vertical: string;
  status: string;
  page: number;
  pageSize: number;
};

export async function listAdminPlans({
  q,
  vertical,
  status,
  page,
  pageSize,
}: AdminPlanListParams): Promise<{
  rows: PlannerPlanMeta[];
  total: number;
}> {
  const where: Prisma.PlannerPlanWhereInput = {};

  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { ownerName: { contains: q, mode: "insensitive" } },
      { ownerEmail: { contains: q, mode: "insensitive" } },
    ];
  }

  if (isPlannerVertical(vertical)) {
    where.vertical = vertical;
  }

  if (isPlannerPlanStatus(status)) {
    where.status = status;
  }

  const [total, rows] = await Promise.all([
    prisma.plannerPlan.count({ where }),
    prisma.plannerPlan.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    rows: rows.map(toPlanMeta),
    total,
  };
}

export async function getAdminPlan(
  id: string,
): Promise<SavedPlannerPlan | null> {
  const row = await getPlanRecordById(id);
  return row ? toSavedPlan(row) : null;
}

export async function getAdminPlanMeta(
  id: string,
): Promise<PlannerPlanMeta | null> {
  const row = await getPlanRecordById(id);
  return row ? toPlanMeta(row) : null;
}

export async function getAdminPlanCounts(): Promise<{
  total: number;
  draft: number;
  completed: number;
}> {
  const [total, draft, completed] = await Promise.all([
    prisma.plannerPlan.count(),
    prisma.plannerPlan.count({ where: { status: "draft" } }),
    prisma.plannerPlan.count({ where: { status: "completed" } }),
  ]);

  return { total, draft, completed };
}

export function plannerVerticalLabel(vertical: PlannerVertical): string {
  switch (vertical) {
    case "healthcare":
      return "Hospital";
    case "hospitality":
      return "Hotel";
    case "universities":
      return "University";
  }
}
