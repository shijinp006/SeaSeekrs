-- AlterTable: what is on board each boat (ids of Amenity); none yet, so each shows the amenities of its service
ALTER TABLE "Boat" ADD COLUMN "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[];
