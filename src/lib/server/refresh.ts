import "server-only";
import { revalidateTag } from "next/cache";

// What the admin panel and the studio keep from the database, and what drops it. Every change made in the panel goes
// through route() (api.ts), which drops everything tagged STUDIO_TAG once it has saved. The rest come from outside the
// panel and drop their own tag: a booking sent from the website, a sign-in, a sign-out.

/** On everything the studio and the admin panel keep from the database */
export const STUDIO_TAG = "studio";
/** On what is read from the bookings: a booking sent from the website drops it */
export const BOOKINGS_TAG = "bookings";
/** On the list of users: a sign-in changes "last signed in" */
export const USERS_TAG = "users";
/** One signed-in session */
export const sessionTag = (id: string) => `session-${id}`;

export const refreshStudio = () => revalidateTag(STUDIO_TAG, { expire: 0 });
export const refreshBookings = () => revalidateTag(BOOKINGS_TAG, { expire: 0 });
export const refreshUsers = () => revalidateTag(USERS_TAG, { expire: 0 });
export const refreshSession = (id: string) => revalidateTag(sessionTag(id), { expire: 0 });

/**
 * For what can change outside the panel (bookings, users): kept until it changes, and in any case read again after
 * five minutes, so a change that dropped nothing (an instance that did not hear of it) shows soon after.
 */
export const UNTIL_CHANGED_OR_SOON = { stale: 30, revalidate: 300, expire: 3600 };
