-- AlterTable: every photo of a boat; the one it had becomes the first
ALTER TABLE "Boat" ADD COLUMN "photos" TEXT[] DEFAULT ARRAY[]::TEXT[];
UPDATE "Boat" SET "photos" = ARRAY["photo"] WHERE "photo" <> '';
