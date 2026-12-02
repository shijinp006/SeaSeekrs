import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { STUDIO_TAG, UNTIL_CHANGED_OR_SOON, USERS_TAG } from "./refresh";

// The accounts, for the admin panel. Kept until one changes: in the panel (refreshStudio) or by signing in, which
// writes "last signed in" (refreshUsers).

function untilChanged() {
  cacheTag(STUDIO_TAG, USERS_TAG);
  cacheLife(UNTIL_CHANGED_OR_SOON);
}

export async function countActiveUsers() {
  "use cache";
  untilChanged();
  return db.user.count({ where: { active: true } });
}

/** One page of the accounts, oldest first, with how many there are; past the last page, the last one */
export async function usersPage(wanted: number, perPage: number) {
  "use cache";
  untilChanged();
  const pageOf = (page: number) =>
    db.user.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip: (page - 1) * perPage, take: perPage, omit: { passwordHash: true } });
  // the count and the page asked for together: one round trip to the database
  const [total, found] = await Promise.all([db.user.count(), pageOf(wanted)]);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(pages, wanted);
  return { total, pages, page, users: page === wanted ? found : await pageOf(page) };
}
