-- AlterTable
ALTER TABLE "RoomTemplate" ADD COLUMN     "accessible" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "accessibleBathroom" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bathroomType" TEXT NOT NULL DEFAULT 'none',
ADD COLUMN     "defaultStudentSeats" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "UniversityField" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "adminEdited" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "UniversityField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UniversityProgram" (
    "id" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "requiredRooms" JSONB NOT NULL,
    "recommendedRooms" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "adminEdited" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "UniversityProgram_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UniversityProgram_fieldId_idx" ON "UniversityProgram"("fieldId");

-- AddForeignKey
ALTER TABLE "UniversityProgram" ADD CONSTRAINT "UniversityProgram_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "UniversityField"("id") ON DELETE CASCADE ON UPDATE CASCADE;
