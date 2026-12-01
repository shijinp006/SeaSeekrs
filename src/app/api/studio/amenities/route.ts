import { body, route } from "@/lib/server/api";
import { listAmenities, nextAmenityOrder } from "@/lib/server/amenities";
import { EDITORS } from "@/lib/server/boats";
import { db } from "@/lib/server/db";
import { log } from "@/lib/server/log";
import { refreshSite } from "@/lib/server/site";
import { amenitySchema } from "@/lib/server/validate";

// The amenities each service can pick from. Admins and SEO specialists only (token checked by the proxy, session and
// role by route()). A change is on the website at once.
// GET  /api/studio/amenities → AmenityRow[]
// POST /api/studio/amenities { icon, title, text } → AmenityRow

export const GET = route(() => listAmenities(), { ...EDITORS, changes: false });

export const POST = route(async (request, { user }) => {
  const data = await body(request, amenitySchema);
  const row = await db.amenity.create({
    data: { ...data, sortOrder: await nextAmenityOrder(), updatedBy: user.email },
    select: { id: true, icon: true, title: true, text: true, sortOrder: true },
  });
  log.info({ userId: user.id, amenityId: row.id }, "amenity added");
  refreshSite();
  return row;
}, EDITORS);
