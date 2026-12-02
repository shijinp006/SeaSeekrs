-- AlterTable: boats no longer have amenities of their own (the field was removed from the form; every list was empty)
ALTER TABLE "Boat" DROP COLUMN "amenities";
