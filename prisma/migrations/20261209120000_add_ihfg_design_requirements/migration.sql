-- iHFG room design requirements and RDS area mapping.

-- AlterTable
ALTER TABLE "RoomTemplate" ADD COLUMN     "ihfgCode" TEXT,
ADD COLUMN     "ihfgName" TEXT,
ADD COLUMN     "ihfgUrl" TEXT,
ADD COLUMN     "ihfgMatchType" TEXT,
ADD COLUMN     "minimumAreaSqm" INTEGER,
ADD COLUMN     "areaConfidence" TEXT;

-- CreateTable
CREATE TABLE "DesignRequirement" (
    "requirementId" TEXT NOT NULL,
    "requirementKey" TEXT NOT NULL,
    "vertical" TEXT NOT NULL DEFAULT 'healthcare',
    "scope" TEXT NOT NULL,
    "scopeId" TEXT NOT NULL,
    "roomCategory" TEXT NOT NULL,
    "roomName" TEXT,
    "section" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "requirement" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "appliesTo" TEXT[],
    "quantity" TEXT,
    "unit" TEXT,
    "notes" TEXT,
    "confidence" TEXT NOT NULL,
    "isKey" BOOLEAN NOT NULL DEFAULT false,
    "lastVerifiedAt" TIMESTAMP(3) NOT NULL,
    "primarySourceId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DesignRequirement_pkey" PRIMARY KEY ("requirementId")
);

-- CreateTable
CREATE TABLE "DesignRequirementSource" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "requirementId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "sourceTitle" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "url" TEXT,
    "region" TEXT,
    "guidanceType" TEXT NOT NULL,
    "sectionOrQuote" TEXT,
    "verifiedOn" TIMESTAMP(3) NOT NULL,
    "verificationNote" TEXT,

    CONSTRAINT "DesignRequirementSource_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DesignRequirement_vertical_scope_idx" ON "DesignRequirement"("vertical", "scope");

-- CreateIndex
CREATE INDEX "DesignRequirement_vertical_scopeId_idx" ON "DesignRequirement"("vertical", "scopeId");

-- CreateIndex
CREATE INDEX "DesignRequirement_section_idx" ON "DesignRequirement"("section");

-- CreateIndex
CREATE UNIQUE INDEX "DesignRequirement_vertical_scopeId_requirementKey_key" ON "DesignRequirement"("vertical", "scopeId", "requirementKey");

-- CreateIndex
CREATE INDEX "DesignRequirementSource_requirementId_idx" ON "DesignRequirementSource"("requirementId");

-- CreateIndex
CREATE INDEX "DesignRequirementSource_sourceId_idx" ON "DesignRequirementSource"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "DesignRequirementSource_requirementId_sourceId_role_key" ON "DesignRequirementSource"("requirementId", "sourceId", "role");

-- AddForeignKey
ALTER TABLE "DesignRequirementSource" ADD CONSTRAINT "DesignRequirementSource_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "DesignRequirement"("requirementId") ON DELETE CASCADE ON UPDATE CASCADE;
