import Image from "next/image";
import { AmenitySvg } from "@/lib/amenities";

type Amenity = { icon: string; title: string; text: string };

/**
 * What a service provides on board: numbered cards with an icon, over a dim photo of the service.
 * Nothing when the service has none.
 */
export default function ServiceAmenities({ amenities, title, photo }: { amenities: Amenity[]; title: string; photo?: string }) {
  if (!amenities.length) return null;
  return (
    <section data-tone="deep" aria-labelledby="amenities-title" className="relative isolate overflow-hidden py-16 md:py-24">
      {photo && (
        <>
          <Image src={photo} alt="" fill sizes="100vw" className="-z-20 scale-105 object-cover blur-[3px]" />
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0c1a2a]/75 via-[#0c1a2a]/55 to-[#0c1a2a]/80" />
        </>
      )}
      <div className="container-x">
        <p className="kicker text-(--accent)">On board</p>
        <h2 id="amenities-title" data-aos="fade-up" className="display t-section mt-3">
          What {title} includes
        </h2>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {amenities.map((a, i) => (
            <li
              key={`${a.title}-${i}`}
              data-aos="fade-up"
              data-aos-delay={(i % 3) * 110}
              className="flex flex-col rounded-port border border-white/12 bg-white/[0.08] p-6 backdrop-blur-md transition-colors hover:bg-white/[0.13] sm:p-7"
            >
              <AmenitySvg icon={a.icon} className="size-14 text-white" />
              <span className="mt-6 font-serif text-[1rem] font-semibold tabular-nums text-white/85">{String(i + 1).padStart(2, "0")}.</span>
              <h3 className="mt-1 font-serif text-[1.45rem] font-bold uppercase italic leading-tight tracking-[0.01em] text-(--accent)">{a.title}</h3>
              {a.text && <p className="mt-3 leading-relaxed text-white/85">{a.text}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
