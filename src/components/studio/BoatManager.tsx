"use client";

import { useState } from "react";
import { isOnWebsite, type BoatRow } from "@/lib/boats";
import { BoatList, type Service } from "./Boats";
import { LINE, Note } from "./ui";

// The Boats page: pick a service (its category), then add, change, order or delete its boats and set their status.
// Only the Available ones are on the website. Every change is live at once. The same list is in the form of each service.

export default function BoatManager({ services, initial, start }: { services: Service[]; initial: BoatRow[]; start?: string }) {
  const [boats, setBoats] = useState(initial);
  const [current, setCurrent] = useState(services.some((s) => s.slug === start) ? start! : (services[0]?.slug ?? ""));
  const service = services.find((s) => s.slug === current);

  const pick = (slug: string) => {
    setCurrent(slug);
    window.history.replaceState(null, "", `?service=${slug}`); // a reload stays on this service
  };

  if (!service) return <Note text="Add a service first: every boat belongs to one." />;
  const of = (slug: string) => boats.filter((b) => b.serviceSlug === slug);
  const mine = of(current);

  return (
    <>
      {/* the services are the categories */}
      <nav aria-label="Services" className="mb-6 flex flex-wrap gap-2">
        {services.map((s) => {
          const here = s.slug === current;
          const all = of(s.slug);
          return (
            <button
              key={s.slug}
              type="button"
              onClick={() => pick(s.slug)}
              aria-pressed={here}
              className={here ? `${LINE} border-(--accent) bg-(--accent)! text-white!` : LINE}
              title={`${all.filter((b) => isOnWebsite(b.status)).length} of ${all.length} available`}
            >
              {s.title} <span className="opacity-70">{all.length}</span>
            </button>
          );
        })}
      </nav>
      <p className="mb-4 text-[0.9375rem] text-(--mute)">
        <strong className="font-medium text-ink">{service.title}</strong>: {mine.filter((b) => isOnWebsite(b.status)).length} of {mine.length} on the website
      </p>
      <BoatList service={service} boats={boats} setBoats={setBoats} services={services} onMoved={pick} />
    </>
  );
}
