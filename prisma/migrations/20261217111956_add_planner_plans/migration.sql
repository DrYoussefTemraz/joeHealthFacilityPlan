-- CreateTable
CREATE TABLE "PlannerPlan" (
    "id" TEXT NOT NULL,
    "vertical" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "ownerName" TEXT,
    "ownerEmail" TEXT,
    "data" JSONB NOT NULL,
    "summary" JSONB,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "lastEditedBy" TEXT NOT NULL DEFAULT 'planner',
    "editTokenHash" TEXT,
    "adminNotes" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlannerPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlannerPlan_editTokenHash_idx" ON "PlannerPlan"("editTokenHash");

-- CreateIndex
CREATE INDEX "PlannerPlan_vertical_idx" ON "PlannerPlan"("vertical");

-- CreateIndex
CREATE INDEX "PlannerPlan_status_idx" ON "PlannerPlan"("status");

-- CreateIndex
CREATE INDEX "PlannerPlan_updatedAt_idx" ON "PlannerPlan"("updatedAt");
