-- CreateTable
CREATE TABLE "EgyCodeRoomSpec" (
    "id" TEXT NOT NULL,
    "roomTemplateId" TEXT,
    "kind" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "matchType" TEXT NOT NULL,
    "codeMinAreaSqm" DOUBLE PRECISION,
    "areaBasis" TEXT,
    "areaBasisType" TEXT NOT NULL,
    "areaRateSqm" DOUBLE PRECISION,
    "areaFloorSqm" DOUBLE PRECISION,
    "singleRoomMinAreaSqm" DOUBLE PRECISION,
    "doubleRoomMinAreaSqm" DOUBLE PRECISION,
    "codeMinSideM" DOUBLE PRECISION,
    "patientBeds" INTEGER,
    "sanitaryRequirements" TEXT,
    "codeUtilities" TEXT,
    "codeEquipmentFurniture" TEXT,
    "codeOtherRequirements" TEXT,
    "codeSpecification" TEXT,
    "codeClause" TEXT,
    "codePage" TEXT,
    "reviewNote" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "EgyCodeRoomSpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EgyCodeGeneralRule" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "appliesTo" TEXT NOT NULL,
    "requirement" TEXT NOT NULL,
    "codeClause" TEXT,
    "codePage" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "EgyCodeGeneralRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EgyCodeFinish" (
    "id" TEXT NOT NULL,
    "spaceType" TEXT NOT NULL,
    "floorCriteria" TEXT NOT NULL,
    "wallCriteria" TEXT NOT NULL,
    "ceilingCriteria" TEXT NOT NULL,
    "codeClause" TEXT,
    "codePage" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "EgyCodeFinish_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EgyCodeRoomSpec_roomTemplateId_idx" ON "EgyCodeRoomSpec"("roomTemplateId");

-- CreateIndex
CREATE INDEX "EgyCodeRoomSpec_kind_idx" ON "EgyCodeRoomSpec"("kind");

-- CreateIndex
CREATE INDEX "EgyCodeRoomSpec_category_idx" ON "EgyCodeRoomSpec"("category");

-- CreateIndex
CREATE INDEX "EgyCodeGeneralRule_topic_idx" ON "EgyCodeGeneralRule"("topic");
