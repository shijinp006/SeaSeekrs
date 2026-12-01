import { ApiError, body, route } from "@/lib/server/api";
import { checkService, EDITORS } from "@/lib/server/boats";
import { db } from "@/lib/server/db";
import { log } from "@/lib/server/log";
import { refreshSite } from "@/lib/server/site";
import { boatPatchSchema, uuidSchema } from "@/lib/server/validate";


// One boat: change it (any field, its status alone, or its place) or delete it. Admins and SEO specialists only.

const idOf = (id: string) => {
  if (!uuidSchema.safeParse(id).success) throw new ApiError(404, "Not found");
  return id;
};

export const PATCH = route<{ id: string }>(async (request, { user, params }) => {
  const id = idOf(params.id);
  const data = await body(request, boatPatchSchema);
  if (data.serviceSlug) await checkService(data.serviceSlug);
  // the main photo is always the first of them
  const photo = data.photos ? { photo: data.photos[0] ?? "" } : {};
  const boat = await db.boat.update({ where: { id }, data: { ...data, ...photo, updatedBy: user.email } });
  log.info({ userId: user.id, boatId: id, status: data.status }, "boat changed");
  refreshSite();
  return boat;
}, EDITORS);

export const DELETE = route<{ id: string }>(async (_request, { user, params }) => {
  const id = idOf(params.id);
  await db.boat.delete({ where: { id }, select: { id: true } });
  log.info({ userId: user.id, boatId: id }, "boat deleted");
  refreshSite();
}, EDITORS);
