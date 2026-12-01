import type { Metadata } from "next";
import AmenityManager from "@/components/studio/Amenities";
import Heading from "@/components/studio/Heading";
import { listAmenities } from "@/lib/server/amenities";
import { requireUser } from "@/lib/server/session";

export const instant = false;
export const metadata: Metadata = { title: "Amenities" };

/** What services can provide on board. Each service picks its own from these, in its form. */
export default async function Amenities() {
  await requireUser("ADMIN");
  const rows = await listAmenities().catch(() => []);
  return (
    <>
      <Heading title="Amenities" text="Make each amenity once: an icon, a name and a short line. Then pick them in the form of each service. Changes are live at once." />
      <AmenityManager initial={rows} />
    </>
  );
}
