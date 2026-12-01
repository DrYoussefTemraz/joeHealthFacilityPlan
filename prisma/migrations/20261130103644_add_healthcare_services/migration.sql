-- AlterTable
ALTER TABLE "RoomTemplate" ADD COLUMN     "defaultServiceDepartmentCode" TEXT;

-- CreateTable
CREATE TABLE "ServiceSpecialty" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "serviceFamily" TEXT NOT NULL,
    "defaultDepartmentType" TEXT NOT NULL,
    "defaultDepartmentCode" TEXT,
    "defaultEquipment" TEXT,
    "subspecialties" TEXT,
    "description" TEXT,
    "commonServices" TEXT,
    "planningNotes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ServiceSpecialty_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "ServiceDepartment" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "departmentType" TEXT NOT NULL,
    "serviceFamily" TEXT NOT NULL,
    "description" TEXT,
    "typicalServices" TEXT,
    "adjacencies" TEXT,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ServiceDepartment_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "ServiceCategoryDef" (
    "name" TEXT NOT NULL,
    "definition" TEXT NOT NULL,
    "examples" TEXT,
    "defaultUnit" TEXT,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ServiceCategoryDef_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "ServiceTemplate" (
    "id" TEXT NOT NULL,
    "vertical" TEXT NOT NULL DEFAULT 'healthcare',
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "serviceFamily" TEXT NOT NULL,
    "specialtyCode" TEXT NOT NULL,
    "subspecialty" TEXT,
    "departmentCode" TEXT NOT NULL,
    "departmentType" TEXT NOT NULL,
    "serviceSetting" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "description" TEXT,
    "durationMinutes" INTEGER,
    "prepInstructions" TEXT,
    "planningUnit" TEXT,
    "staffRoles" TEXT,
    "equipmentGroup" TEXT,
    "isClinical" BOOLEAN NOT NULL,
    "isBillable" BOOLEAN NOT NULL,
    "priceStatus" TEXT NOT NULL,
    "chargeCode" TEXT,
    "chargeAmountEgp" INTEGER,
    "chargeCurrency" TEXT NOT NULL DEFAULT 'EGP',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT,
    "arabicName" TEXT,
    "synonyms" TEXT,
    "dataQuality" TEXT NOT NULL,
    "roomCategories" TEXT[],
    "roomTemplateIds" TEXT[],
    "isRoomBased" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ServiceTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ServiceSpecialty_name_key" ON "ServiceSpecialty"("name");

-- CreateIndex
CREATE INDEX "ServiceSpecialty_serviceFamily_idx" ON "ServiceSpecialty"("serviceFamily");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceDepartment_name_key" ON "ServiceDepartment"("name");

-- CreateIndex
CREATE INDEX "ServiceDepartment_departmentType_idx" ON "ServiceDepartment"("departmentType");

-- CreateIndex
CREATE INDEX "ServiceDepartment_serviceFamily_idx" ON "ServiceDepartment"("serviceFamily");

-- CreateIndex
CREATE INDEX "ServiceTemplate_departmentCode_idx" ON "ServiceTemplate"("departmentCode");

-- CreateIndex
CREATE INDEX "ServiceTemplate_specialtyCode_idx" ON "ServiceTemplate"("specialtyCode");

-- CreateIndex
CREATE INDEX "ServiceTemplate_category_idx" ON "ServiceTemplate"("category");

-- CreateIndex
CREATE INDEX "ServiceTemplate_isRoomBased_idx" ON "ServiceTemplate"("isRoomBased");

-- CreateIndex
CREATE INDEX "ServiceTemplate_vertical_idx" ON "ServiceTemplate"("vertical");

-- AddForeignKey
ALTER TABLE "ServiceTemplate" ADD CONSTRAINT "ServiceTemplate_specialtyCode_fkey" FOREIGN KEY ("specialtyCode") REFERENCES "ServiceSpecialty"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceTemplate" ADD CONSTRAINT "ServiceTemplate_departmentCode_fkey" FOREIGN KEY ("departmentCode") REFERENCES "ServiceDepartment"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceTemplate" ADD CONSTRAINT "ServiceTemplate_category_fkey" FOREIGN KEY ("category") REFERENCES "ServiceCategoryDef"("name") ON DELETE RESTRICT ON UPDATE CASCADE;
