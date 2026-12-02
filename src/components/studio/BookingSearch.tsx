"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { STATUS_LABEL, STATUSES, type BookingStatus } from "@/lib/booking";
import type { BookingsPage } from "@/lib/server/bookings";
import BookingList from "./BookingList";
import { CARD, INPUT, LINE } from "./styles";
import { Icon, Note } from "./ui";

// The Bookings page below its heading: the status tabs, the search and the bookings found.
// The search asks the server as the admin types: 350 ms after the last key (debounce), a newer search cancels the one
// still on its way (AbortController), and one that takes longer than 10 s is given up with a word about it.

const WAIT = 350;
const GIVE_UP = 10_000;

type Counts = Record<BookingStatus | "all", number>;

const hrefOf = (status: BookingStatus | undefined, q: string, page = 1) => {
  const p = new URLSearchParams();
  if (status) p.set("status", status);
  if (q) p.set("q", q);
  if (page > 1) p.set("page", String(page));
  return `/admin/bookings${p.size ? `?${p}` : ""}`;
};

export default function BookingSearch({
  initial,
  counts,
  status,
  search,
}: {
  initial: BookingsPage;
  counts: Counts;
  status?: BookingStatus;
  search: string;
}) {
  const [query, setQuery] = useState(search);
  // the bookings shown, and the search they were found for
  const [{ data, q: shownQ }, setResult] = useState({ data: initial, q: search });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const running = useRef<AbortController | null>(null);

  // the server sent the page again (a booking was changed: router.refresh): show it
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setResult((r) => ({ ...r, data: initial }));
  }

  const load = useCallback(
    async (q: string, page = 1) => {
      running.current?.abort(); // the older search is not needed any more
      const mine = new AbortController();
      running.current = mine;
      setLoading(true);
      setError("");
      const url = `/api/studio/bookings?${new URLSearchParams({ q, page: String(page), ...(status && { status }) })}`;
      try {
        const response = await fetch(url, { signal: AbortSignal.any([mine.signal, AbortSignal.timeout(GIVE_UP)]), cache: "no-store" });
        const json = await response.json().catch(() => null);
        if (running.current !== mine) return; // a newer search started meanwhile
        if (!response.ok) throw new Error(response.status === 401 ? "You were signed out. Sign in again, then search." : (json?.error ?? "The search did not work"));
        setResult({ data: json as BookingsPage, q });
        // the address follows, so a reload, the tabs and "Back" keep the search
        window.history.replaceState(null, "", hrefOf(status, q, json.page));
      } catch (e) {
        if (mine.signal.aborted) return; // cancelled by a newer search: nothing to say
        const timedOut = e instanceof DOMException && e.name === "TimeoutError";
        setError(timedOut ? "The search took too long. Try again." : e instanceof TypeError ? "No connection to the server." : (e as Error).message);
      } finally {
        if (running.current === mine) {
          running.current = null;
          setLoading(false);
        }
      }
    },
    [status],
  );

  // debounce: search once the typing stops for a moment
  useEffect(() => {
    const q = query.trim();
    if (q === shownQ) return;
    const timer = setTimeout(() => load(q), WAIT);
    return () => clearTimeout(timer);
  }, [query, shownQ, load]);

  // leaving the page: a search still on its way is cancelled
  useEffect(() => () => running.current?.abort(), []);

  const q = query.trim();
  const tabs = [{ label: "All", count: counts.all, value: undefined }, ...STATUSES.map((s) => ({ label: STATUS_LABEL[s], count: counts[s], value: s }))];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Bookings by status" className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const here = status === t.value;
            return (
              <Link
                key={t.label}
                href={hrefOf(t.value, q)}
                aria-current={here ? "page" : undefined}
                className={here ? `${LINE} border-(--accent) bg-(--accent)! text-white!` : LINE}
              >
                {t.label} <span className="opacity-70">{t.count}</span>
              </Link>
            );
          })}
        </nav>
        <form
          role="search"
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            load(q); // Enter: at once, without waiting
          }}
        >
          <div className="relative">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-(--mute)" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && query && (e.preventDefault(), setQuery(""))}
              maxLength={80}
              placeholder="Name, phone, email or number"
              aria-label="Search bookings"
              aria-busy={loading}
              className={`${INPUT} w-72! pl-9!`}
            />
            {loading && (
              <span aria-hidden className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin rounded-full border-2 border-(--rule) border-t-(--accent)" />
            )}
          </div>
        </form>
      </div>

      <p role="status" className="sr-only">
        {loading ? "Searching…" : `${data.total} ${data.total === 1 ? "booking" : "bookings"} found`}
      </p>
      {error && (
        <div className="mb-4">
          <Note text={error} bad />
        </div>
      )}

      <div className={`transition-opacity ${loading ? "opacity-60" : ""}`}>
        {data.rows.length ? (
          <BookingList
            rows={data.rows}
            onDelete={(id) => setResult((r) => ({ ...r, data: { ...r.data, rows: r.data.rows.filter((b) => b.id !== id), total: Math.max(0, r.data.total - 1) } }))}
          />
        ) : (
          <p className={`${CARD} p-8 text-center text-(--mute)`}>
            {shownQ || status ? "No bookings match." : "No bookings yet. They appear here as soon as someone sends the form on a service page."}
          </p>
        )}
      </div>

      {data.pages > 1 && (
        <nav aria-label="Pages of bookings" className="mt-6 flex items-center justify-between gap-4 text-[0.875rem] text-(--mute)">
          {data.page > 1 ? (
            <button type="button" className={LINE} disabled={loading} onClick={() => load(shownQ, data.page - 1)}>
              Newer
            </button>
          ) : (
            <span />
          )}
          <span>
            Page {data.page} of {data.pages}, {data.total} bookings
          </span>
          {data.page < data.pages ? (
            <button type="button" className={LINE} disabled={loading} onClick={() => load(shownQ, data.page + 1)}>
              Older
            </button>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
