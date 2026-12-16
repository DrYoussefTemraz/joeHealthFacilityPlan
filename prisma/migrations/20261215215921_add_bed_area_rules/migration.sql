-- AlterTable
ALTER TABLE "RoomTemplate" ADD COLUMN     "bedAreaRuleConfidence" TEXT,
ADD COLUMN     "bedAreaRuleSource" TEXT,
ADD COLUMN     "minimumAreaBasis" TEXT,
ADD COLUMN     "multiBedMinimumAreaPerBedSqm" INTEGER;
