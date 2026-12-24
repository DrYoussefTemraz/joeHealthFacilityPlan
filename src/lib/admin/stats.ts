import { prisma } from "@/lib/db";

export type DashboardStats = {
  facilities: number;
  zones: number;
  projects: number;
  assets: number;
  healthcareAssets: number;
  hospitalityAssets: number;
  rooms: number;
  healthcareRooms: number;
  hospitalityRooms: number;
  staffingDepartments: number;
  healthcareStaffingDepartments: number;
  hospitalityStaffingDepartments: number;
  staffRoles: number;
  staffingLines: number;
  services: number;
  activeServices: number;
  reviewRequests: number;
  openReviewRequests: number;
  plannerPlans: number;
  completedPlans: number;
  draftPlans: number;
  universityAssets: number;
  universityRooms: number;
};

export type RecentReviewRequest = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: string;
  createdAt: string;
};

export async function getDashboardStats(): Promise<{
  stats: DashboardStats;
  recent: RecentReviewRequest[];
}> {
  const [
    facilities,
    zones,
    projects,
    assets,
    healthcareAssets,
    hospitalityAssets,
    rooms,
    healthcareRooms,
    hospitalityRooms,
    staffingDepartments,
    healthcareStaffingDepartments,
    hospitalityStaffingDepartments,
    staffRoles,
    staffingLines,
    services,
    activeServices,
    reviewRequests,
    openReviewRequests,
    plannerPlans,
    completedPlans,
    draftPlans,
    universityAssets,
    universityRooms,
    recent,
  ] = await Promise.all([
    prisma.facility.count(),
    prisma.zone.count(),
    prisma.capitalProject.count(),
    prisma.assetTemplate.count(),
    prisma.assetTemplate.count({ where: { vertical: "healthcare" } }),
    prisma.assetTemplate.count({ where: { vertical: "hospitality" } }),
    prisma.roomTemplate.count(),
    prisma.roomTemplate.count({ where: { vertical: "healthcare" } }),
    prisma.roomTemplate.count({ where: { vertical: "hospitality" } }),
    prisma.staffingDepartment.count(),
    prisma.staffingDepartment.count({ where: { vertical: "healthcare" } }),
    prisma.staffingDepartment.count({ where: { vertical: "hospitality" } }),
    prisma.staffRole.count(),
    prisma.staffingLine.count(),
    prisma.serviceTemplate.count({ where: { vertical: "healthcare" } }),
    prisma.serviceTemplate.count({
      where: { vertical: "healthcare", isActive: true },
    }),
    prisma.reviewRequest.count(),
    prisma.reviewRequest.count({ where: { status: "new" } }),
    prisma.plannerPlan.count(),
    prisma.plannerPlan.count({ where: { status: "completed" } }),
    prisma.plannerPlan.count({ where: { status: "draft" } }),
    prisma.assetTemplate.count({ where: { vertical: "universities" } }),
    prisma.roomTemplate.count({ where: { vertical: "universities" } }),
    prisma.reviewRequest.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        topic: true,
        message: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return {
    stats: {
      facilities,
      zones,
      projects,
      assets,
      healthcareAssets,
      hospitalityAssets,
      rooms,
      healthcareRooms,
      hospitalityRooms,
      staffingDepartments,
      healthcareStaffingDepartments,
      hospitalityStaffingDepartments,
      staffRoles,
      staffingLines,
      services,
      activeServices,
      reviewRequests,
      openReviewRequests,
      plannerPlans,
      completedPlans,
      draftPlans,
      universityAssets,
      universityRooms,
    },
    recent: recent.map((request) => ({
      id: request.id,
      name: request.name,
      email: request.email,
      topic: request.topic,
      message: request.message,
      status: request.status,
      createdAt: request.createdAt.toISOString(),
    })),
  };
}
