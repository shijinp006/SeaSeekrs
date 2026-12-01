import { ApiError, body, route } from "@/lib/server/api";
import { EDITORS } from "@/lib/server/boats";
import { db } from "@/lib/server/db";
import { log } from "@/lib/server/log";
import { refreshSite } from "@/lib/server/site";
import { amenityPatchSchema, uuidSchema } from "@/lib/server/validate";

// One amenity: change it or delete it. The services that chose a deleted one simply no longer show it.

const idOf = (id: string) => {
  if (!uuidSchema.safeParse(id).success) throw new ApiError(404, "Not found");
  return id;
};

export const PATCH = route<{ id: string }>(async (request, { user, params }) => {
  const id = idOf(params.id);
  const data = await body(request, amenityPatchSchema);
  const row = await db.amenity.update({ where: { id }, data: { ...data, updatedBy: user.email }, select: { id: true, icon: true, title: true, text: true, sortOrder: true } });
  log.info({ userId: user.id, amenityId: id }, "amenity changed");
  refreshSite();
  return row;
}, EDITORS);

export const DELETE = route<{ id: string }>(async (_request, { user, params }) => {
  const id = idOf(params.id);
  await db.amenity.delete({ where: { id }, select: { id: true } });
  log.info({ userId: user.id, amenityId: id }, "amenity deleted");
  refreshSite();
}, EDITORS);
