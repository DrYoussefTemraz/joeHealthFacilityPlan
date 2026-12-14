-- AlterTable
ALTER TABLE "RoomTemplate" ADD COLUMN     "defaultStaffingDepartmentId" TEXT;

-- CreateTable
CREATE TABLE "StaffingDepartment" (
    "id" TEXT NOT NULL,
    "vertical" TEXT NOT NULL DEFAULT 'healthcare',
    "name" TEXT NOT NULL,
    "departmentType" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "StaffingDepartment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffRole" (
    "id" TEXT NOT NULL,
    "vertical" TEXT NOT NULL DEFAULT 'healthcare',
    "staffType" TEXT NOT NULL,
    "discipline" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "grade" TEXT,
    "description" TEXT,
    "departmentIds" TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "StaffRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffingLine" (
    "id" TEXT NOT NULL,
    "vertical" TEXT NOT NULL DEFAULT 'healthcare',
    "departmentId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "shiftLabel" TEXT NOT NULL DEFAULT 'Day',
    "employmentType" TEXT NOT NULL DEFAULT 'full-time',
    "staffCount" INTEGER NOT NULL DEFAULT 0,
    "hoursPerShift" DOUBLE PRECISION NOT NULL DEFAULT 8,
    "shiftsPerWeek" DOUBLE PRECISION NOT NULL DEFAULT 6,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "StaffingLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StaffingDepartment_vertical_idx" ON "StaffingDepartment"("vertical");

-- CreateIndex
CREATE INDEX "StaffingDepartment_departmentType_idx" ON "StaffingDepartment"("departmentType");

-- CreateIndex
CREATE UNIQUE INDEX "StaffingDepartment_vertical_name_key" ON "StaffingDepartment"("vertical", "name");

-- CreateIndex
CREATE INDEX "StaffRole_vertical_idx" ON "StaffRole"("vertical");

-- CreateIndex
CREATE INDEX "StaffRole_staffType_idx" ON "StaffRole"("staffType");

-- CreateIndex
CREATE UNIQUE INDEX "StaffRole_vertical_name_key" ON "StaffRole"("vertical", "name");

-- CreateIndex
CREATE INDEX "StaffingLine_vertical_idx" ON "StaffingLine"("vertical");

-- CreateIndex
CREATE INDEX "StaffingLine_departmentId_idx" ON "StaffingLine"("departmentId");

-- CreateIndex
CREATE INDEX "StaffingLine_roleId_idx" ON "StaffingLine"("roleId");

-- AddForeignKey
ALTER TABLE "StaffingLine" ADD CONSTRAINT "StaffingLine_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "StaffingDepartment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffingLine" ADD CONSTRAINT "StaffingLine_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "StaffRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;
