import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { CardArrow } from "@/components/Icons";
import { Tagged } from "@/components/Title";
import type { PublicBoat } from "@/lib/boats";
import type { Site } from "@/lib/server/site";
import type { Service } from "@/lib/services";

/** Boats shown under a card; the rest are counted */
const SHOWN = 3;

export default function ServiceCard({
  service: s,
  site,
  heading = "h2",
  boats = [],
}: {
  service: Service;
  site: Site;
  heading?: "h2" | "h3";
  /** its available boats, listed under the card (the list of services) */
  boats?: PublicBoat[];
}) {
  return (
    <div className="flex h-full flex-col">
    <Link href={`/services/${s.slug}`} className="group card-focus block">
      <ViewTransition name={`service-${s.slug}`} share="morph" default="none">
      <div className="relative aspect-[4/3] overflow-hidden rounded-port bg-navy-deep/10">
        <Image
          src={s.photos[0]}
          alt={site.alts[s.photos[0]] || s.title}
          fill
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw"
          className="card-img object-cover"
        />
        <span className="card-shade absolute inset-0" />
        <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white">
          <Tagged tag={heading === "h2" ? site.content["services.items"].itemTag : ""} as={heading} className="display t-title">
            {s.title}
          </Tagged>
          <CardArrow />
        </div>
      </div>
      </ViewTransition>
      <p className="mt-5 pr-4 leading-relaxed text-(--mute)">{s.summary}</p>
      <p className="mt-3 text-(--accent) underline-offset-4 group-hover:underline">View details</p>
    </Link>
    {boats.length > 0 && <CardBoats slug={s.slug} title={s.title} boats={boats} alts={site.alts} />}
    </div>
  );
}

/** The boats of a service under its card: each opens the service with that boat chosen */
function CardBoats({ slug, title, boats, alts }: { slug: string; title: string; boats: PublicBoat[]; alts: Record<string, string> }) {
  const more = boats.length - SHOWN;
  return (
    <div className="mt-5 border-t border-(--rule) pt-4">
      <p className="kicker text-(--mute)">
        {boats.length} boat{boats.length === 1 ? "" : "s"} available
      </p>
      <ul className="mt-3 space-y-1" aria-label={`Boats for ${title}`}>
        {boats.slice(0, SHOWN).map((b) => {
          const photo = b.photos[0] ?? b.photo;
          const facts = [b.length, b.capacity ? `${b.capacity} guests` : "", b.pricePerHour ? `AED ${b.pricePerHour}/h` : ""].filter(Boolean).join(" · ");
          return (
            <li key={b.id}>
              <Link
                href={`/services/${slug}?boat=${b.id}`}
                className="group/boat -mx-2 flex items-center gap-3 rounded-[0.7rem] px-2 py-1.5 transition-colors hover:bg-navy-deep/[0.04] focus-visible:outline-2 focus-visible:outline-(--accent)"
              >
                <span className="relative block h-10 w-14 shrink-0 overflow-hidden rounded-[0.45rem] bg-navy-deep/10">
                  {photo && <Image src={photo} alt={alts[photo] || b.name} fill sizes="3.5rem" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium leading-snug">{b.name}</span>
                  {facts && <span className="block truncate text-[0.8125rem] leading-snug text-(--mute)">{facts}</span>}
                </span>
                <span aria-hidden className="text-(--mute) transition-transform group-hover/boat:translate-x-0.5">
                  →
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {more > 0 && (
        <Link href={`/services/${slug}`} className="mt-2 inline-block text-[0.875rem] text-(--accent) underline-offset-4 hover:underline">
          +{more} more boat{more === 1 ? "" : "s"}
        </Link>
      )}
    </div>
  );
}
