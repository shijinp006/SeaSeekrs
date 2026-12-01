import "server-only";
import { db } from "./db";

// The numbers of the admin's overview, from the bookings. Read afresh each time, like the bookings themselves.

const TZ = "Asia/Dubai";
const monthKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }); // 2026-12
const monthName = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "short" });
const monthYear = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "short", year: "numeric" });

export type ServiceShare = { service: string; total: number; confirmed: number; guests: number; share: number };
export type MonthPoint = { key: string; label: string; long: string; received: number; confirmed: number };

/** The last `n` months up to this one, oldest first, as 2026-12 keys with their names */
function lastMonths(n: number, now = new Date()) {
  const [y, m] = monthKey.format(now).split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (n - 1 - i), 15));
    return { key: monthKey.format(d), label: monthName.format(d), long: monthYear.format(d) };
  });
}

export async function bookingReport() {
  const months = lastMonths(12);
  const since = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000); // a little over a year: every month above, whole
  const year = monthKey.format(new Date()).slice(0, 4);

  const [recent, byService] = await Promise.all([
    db.booking.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, status: true } }),
    db.booking.groupBy({ by: ["serviceTitle", "status"], _count: { _all: true }, _sum: { guests: true } }),
  ]);

  // received and confirmed (or done) in each of the last 12 months
  const perMonth = new Map(months.map((m) => [m.key, { received: 0, confirmed: 0 }]));
  for (const b of recent) {
    const slot = perMonth.get(monthKey.format(b.createdAt));
    if (!slot) continue;
    slot.received++;
    if (b.status === "CONFIRMED" || b.status === "DONE") slot.confirmed++;
  }
  const trend: MonthPoint[] = months.map((m) => ({ ...m, ...perMonth.get(m.key)! }));

  // this year, January to December
  const thisYear = Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, "0")}`;
    const d = new Date(Date.UTC(Number(year), i, 15));
    return { key, label: monthName.format(d), long: monthYear.format(d), count: recent.filter((b) => monthKey.format(b.createdAt) === key).length };
  });

  // each service: all its bookings, the confirmed or done ones, the guests
  const services = new Map<string, Omit<ServiceShare, "share">>();
  for (const g of byService) {
    const s = services.get(g.serviceTitle) ?? { service: g.serviceTitle, total: 0, confirmed: 0, guests: 0 };
    s.total += g._count._all;
    s.guests += g._sum.guests ?? 0;
    if (g.status === "CONFIRMED" || g.status === "DONE") s.confirmed += g._count._all;
    services.set(g.serviceTitle, s);
  }
  const all = [...services.values()].reduce((n, s) => n + s.total, 0);
  const shares: ServiceShare[] = [...services.values()]
    .map((s) => ({ ...s, share: all ? Math.round((s.total / all) * 100) : 0 }))
    .sort((a, b) => b.total - a.total);

  return { trend, thisYear, year, shares };
}
