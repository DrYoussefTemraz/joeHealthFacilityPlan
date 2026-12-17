-- AlterTable
ALTER TABLE "ServiceCategoryDef" ADD COLUMN     "adminEdited" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ServiceDepartment" ADD COLUMN     "adminEdited" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ServiceSpecialty" ADD COLUMN     "adminEdited" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ServiceTemplate" ADD COLUMN     "adminEdited" BOOLEAN NOT NULL DEFAULT false;
