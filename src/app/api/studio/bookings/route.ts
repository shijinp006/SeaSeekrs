import { route } from "@/lib/server/api";
import { bookingsPage } from "@/lib/server/bookings";
import { STATUSES, type BookingStatus } from "@/lib/booking";

// The search of the Bookings page, as the admin types. Admins only: names and phone numbers.
// GET /api/studio/bookings?q=sam&status=CONFIRMED&page=2 → { rows, total, pages, page }

export const GET = route(
  async (request) => {
    const params = new URL(request.url).searchParams;
    const status = STATUSES.find((s) => s === params.get("status")) as BookingStatus | undefined;
    const search = (params.get("q") ?? "").trim().slice(0, 80);
    const page = Math.floor(Number(params.get("page"))) || 1;
    return bookingsPage({ status, search, page });
  },
  { role: "ADMIN", changes: false },
);
