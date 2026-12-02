import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { BoatRow, PublicBoat } from "@/lib/boats";
import { yachtsFor, type Service } from "@/lib/services";
import { ApiError } from "./api";
import { db } from "./db";
import { STUDIO_TAG } from "./refresh";
import { RETRY, SITE_TAG, UNTIL_CHANGED, type Site } from "./site";
import { getSections } from "./studio";

const ROW = {
  id: true,
  serviceSlug: true,
  name: true,
  description: true,
  photo: true,
  photos: true,
  length: true,
  capacity: true,
  pricePerHour: true,
  status: true,
  sortOrder: true,
} as const;

const ORDER = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

/** Every boat, for the admin panel and the studio; one service only when `service` is given */
export async function listBoats(service?: string): Promise<BoatRow[]> {
  "use cache";
  cacheTag(STUDIO_TAG); // every change to a boat goes through the panel, which drops it
  cacheLife(UNTIL_CHANGED);
  return db.boat.findMany({ where: service ? { serviceSlug: service } : undefined, orderBy: [{ serviceSlug: "asc" }, ...ORDER], select: ROW });
}

/** How many boats there are of each status, for the admin's overview */
export async function countBoats() {
  "use cache";
  cacheTag(STUDIO_TAG);
  cacheLife(UNTIL_CHANGED);
  return db.boat.groupBy({ by: ["status"], _count: { _all: true } });
}

/** What a visitor sees of a boat. One saved before boats had several photos: its one photo. */
const toPublic = ({ id, name, description, photo, photos, length, capacity, pricePerHour }: BoatRow): PublicBoat => ({
  id,
  name,
  description,
  photo,
  photos: photos.length ? photos : photo ? [photo] : [],
  length,
  capacity,
  pricePerHour,
});

/** The boats of a service that visitors may see and book. Kept with the pages until a boat changes (refreshSite). */
export async function availableBoats(service: string): Promise<PublicBoat[]> {
  "use cache";
  cacheTag(SITE_TAG);
  try {
    const rows = await db.boat.findMany({ where: { serviceSlug: service, status: "AVAILABLE" }, orderBy: ORDER, select: ROW });
    cacheLife(UNTIL_CHANGED);
    return rows.map(toPublic);
  } catch {
    cacheLife(RETRY); // without a database: no boats, and look again soon
    return [];
  }
}

/** The next free place at the end of a service's list */
export async function nextOrder(service: string) {
  const last = await db.boat.findFirst({ where: { serviceSlug: service }, orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  return (last?.sortOrder ?? -1) + 1;
}

/** Who may add, change and delete boats */
export const EDITORS = { roles: ["ADMIN" as const, "SEO" as const] };

/** The service has to exist: a boat is always under one */
export async function checkService(slug: string) {
  const services = (await getSections())["services.items"].value.items;
  if (!services.some((s) => s.slug === slug)) throw new ApiError(422, "Some fields need another look", { serviceSlug: "Choose a service" });
}

/** The names a booking may choose from: the available boats of the service, else its yachts as before */
export async function bookableNames(service: Service, site: Site) {
  const boats = await availableBoats(service.slug);
  return boats.length ? boats.map((b) => b.name) : yachtsFor(service, site).map((y) => y.title);
}
