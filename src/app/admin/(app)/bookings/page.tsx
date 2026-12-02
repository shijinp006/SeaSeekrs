import type { Metadata } from "next";
import BookingSearch from "@/components/studio/BookingSearch";
import Heading from "@/components/studio/Heading";
import { STATUSES, type BookingStatus } from "@/lib/booking";
import { bookingsPage, countBookings } from "@/lib/server/bookings";
import { withUser } from "@/lib/server/session";

export const instant = false;
export const metadata: Metadata = { title: "Bookings" };

type Query = { status?: string | string[]; q?: string | string[]; page?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** The bookings, by status, with a search that asks the server as the admin types (BookingSearch) */
export default async function Bookings({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const status = STATUSES.find((s) => s === one(query.status)) as BookingStatus | undefined;
  const search = one(query.q).trim().slice(0, 80);
  const [, [counts, initial]] = await withUser("ADMIN", () =>
    Promise.all([countBookings(), bookingsPage({ status, search, page: Math.floor(Number(one(query.page))) || 1 })]),
  );
  return (
    <>
      <Heading title="Bookings" text="Sent with “Book now” on the service pages." />
      {/* keyed by the tab: another status starts from what the server found for it */}
      <BookingSearch key={status ?? "all"} initial={initial} counts={counts} status={status} search={search} />
    </>
  );
}
