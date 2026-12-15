-- AlterTable
ALTER TABLE "RoomTemplate" ADD COLUMN     "defaultBedClassId" TEXT;

-- CreateTable
CREATE TABLE "BedClass" (
    "id" TEXT NOT NULL,
    "vertical" TEXT NOT NULL DEFAULT 'healthcare',
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "includeInBedCount" BOOLEAN NOT NULL DEFAULT true,
    "unitLabel" TEXT,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "BedClass_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BedClass_vertical_idx" ON "BedClass"("vertical");

-- CreateIndex
CREATE INDEX "BedClass_group_idx" ON "BedClass"("group");

-- CreateIndex
CREATE UNIQUE INDEX "BedClass_vertical_name_key" ON "BedClass"("vertical", "name");

-- CreateIndex
CREATE INDEX "RoomTemplate_defaultBedClassId_idx" ON "RoomTemplate"("defaultBedClassId");

-- AddForeignKey
ALTER TABLE "RoomTemplate" ADD CONSTRAINT "RoomTemplate_defaultBedClassId_fkey" FOREIGN KEY ("defaultBedClassId") REFERENCES "BedClass"("id") ON DELETE SET NULL ON UPDATE CASCADE;
