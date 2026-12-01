import Image from "next/image";
import BookNow from "@/components/BookNow";
import type { PublicBoat } from "@/lib/boats";
import { BTN_GOLD } from "@/lib/motion";

const aed = new Intl.NumberFormat("en-AE");

/** The available boats of a service, each with its own "Book this boat". Nothing when the service has none. */
export default function ServiceBoats({
  boats,
  service,
  chat,
  alts,
}: {
  boats: PublicBoat[];
  service: { slug: string; title: string };
  chat: string;
  alts: Record<string, string>;
}) {
  if (!boats.length) return null;
  const names = boats.map((b) => b.name);
  return (
    <section data-tone="shallow" aria-labelledby="boats-title" className="py-16 md:py-24">
      <div className="container-x">
        <p className="kicker text-(--accent)">{service.title}</p>
        <h2 id="boats-title" data-aos="fade-up" className="display t-section mt-3">
          Available boats
        </h2>
        <p className="mt-4 max-w-xl t-lead text-(--mute)">
          {boats.length === 1 ? "One boat is" : `${boats.length} boats are`} ready to book for {service.title.toLowerCase()}.
        </p>
        <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {boats.map((b, i) => (
            <li key={b.id} data-aos="fade-up" data-aos-delay={(i % 3) * 120} className="flex flex-col">
              <span className="relative block aspect-[3/2] overflow-hidden rounded-port bg-navy-deep/10">
                {b.photo && (
                  <Image src={b.photo} alt={alts[b.photo] || b.name} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw" className="object-cover" />
                )}
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[0.75rem] font-medium text-[#12633a]">
                  <span className="size-1.5 rounded-full bg-[#2c9a68]" /> Available
                </span>
              </span>
              <h3 className="display t-card mt-5">{b.name}</h3>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.875rem] text-(--mute)">
                {b.length && <li>{b.length}</li>}
                {b.capacity > 0 && <li>Up to {b.capacity} guests</li>}
                <li className="font-medium text-(--fg)">{b.pricePerHour ? `AED ${aed.format(b.pricePerHour)} / hour` : "Ask for the price"}</li>
              </ul>
              {b.description && <p className="mt-3 leading-relaxed text-(--mute)">{b.description}</p>}
              <div className="mt-auto pt-6">
                <BookNow service={service} yachts={names} chosen={b.name} chat={chat} className={BTN_GOLD}>
                  Book this boat
                </BookNow>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
