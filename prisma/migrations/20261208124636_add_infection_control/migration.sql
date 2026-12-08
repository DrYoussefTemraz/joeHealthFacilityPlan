-- CreateTable
CREATE TABLE "InfectionControlMeasure" (
    "measureId" TEXT NOT NULL,
    "measureKey" TEXT NOT NULL,
    "vertical" TEXT NOT NULL DEFAULT 'healthcare',
    "scope" TEXT NOT NULL,
    "scopeId" TEXT NOT NULL,
    "roomCategory" TEXT NOT NULL,
    "roomName" TEXT,
    "domain" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "requirement" TEXT NOT NULL,
    "precautionTypes" TEXT[],
    "appliesTo" TEXT[],
    "frequency" TEXT,
    "quantityPerRoom" INTEGER,
    "quantityBasis" TEXT,
    "lifecycleStage" TEXT NOT NULL,
    "designRequirement" TEXT,
    "operationalRequirement" TEXT,
    "verification" TEXT,
    "notes" TEXT,
    "confidence" TEXT NOT NULL,
    "lastVerifiedAt" TIMESTAMP(3) NOT NULL,
    "primarySourceId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "InfectionControlMeasure_pkey" PRIMARY KEY ("measureId")
);

-- CreateTable
CREATE TABLE "InfectionControlSource" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "measureId" TEXT NOT NULL,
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

    CONSTRAINT "InfectionControlSource_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InfectionControlMeasure_vertical_scope_idx" ON "InfectionControlMeasure"("vertical", "scope");

-- CreateIndex
CREATE INDEX "InfectionControlMeasure_vertical_scopeId_idx" ON "InfectionControlMeasure"("vertical", "scopeId");

-- CreateIndex
CREATE INDEX "InfectionControlMeasure_domain_idx" ON "InfectionControlMeasure"("domain");

-- CreateIndex
CREATE UNIQUE INDEX "InfectionControlMeasure_vertical_scopeId_measureKey_key" ON "InfectionControlMeasure"("vertical", "scopeId", "measureKey");

-- CreateIndex
CREATE INDEX "InfectionControlSource_measureId_idx" ON "InfectionControlSource"("measureId");

-- CreateIndex
CREATE INDEX "InfectionControlSource_sourceId_idx" ON "InfectionControlSource"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "InfectionControlSource_measureId_sourceId_role_key" ON "InfectionControlSource"("measureId", "sourceId", "role");

-- AddForeignKey
ALTER TABLE "InfectionControlSource" ADD CONSTRAINT "InfectionControlSource_measureId_fkey" FOREIGN KEY ("measureId") REFERENCES "InfectionControlMeasure"("measureId") ON DELETE CASCADE ON UPDATE CASCADE;
