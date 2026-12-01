import { body, route } from "@/lib/server/api";
import { checkService, EDITORS, listBoats, nextOrder } from "@/lib/server/boats";
import { db } from "@/lib/server/db";
import { log } from "@/lib/server/log";
import { refreshSite } from "@/lib/server/site";
import { boatSchema } from "@/lib/server/validate";

// The boats under each service. Admins and SEO specialists only: the proxy has checked the token, route() checks the
// session and the role. A change is on the website at once.
// GET  /api/studio/boats?service=boat-rental → BoatRow[]
// POST /api/studio/boats { serviceSlug, name, … } → BoatRow

export const GET = route(
  async (request) => {
    const service = new URL(request.url).searchParams.get("service") ?? undefined;
    return listBoats(service && /^[a-z0-9-]{1,80}$/.test(service) ? service : undefined);
  },
  { ...EDITORS, changes: false },
);

export const POST = route(async (request, { user }) => {
  const data = await body(request, boatSchema);
  await checkService(data.serviceSlug);
  const boat = await db.boat.create({ data: { ...data, photo: data.photos[0] ?? "", sortOrder: await nextOrder(data.serviceSlug), updatedBy: user.email } });
  log.info({ userId: user.id, boatId: boat.id, service: boat.serviceSlug }, "boat added");
  refreshSite();
  return boat;
}, EDITORS);
