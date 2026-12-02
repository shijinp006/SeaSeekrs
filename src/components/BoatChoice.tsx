"use client";

import Image from "next/image";
import { createContext, use, useState, useSyncExternalStore } from "react";
import BookNow from "@/components/BookNow";
import Gallery from "@/components/Gallery";
import type { PublicBoat } from "@/lib/boats";
import type { Aos } from "@/lib/motion";

// The page of a service with boats: the visitor chooses a boat, the gallery shows its photos, and "Book now" opens
// with it already chosen. Without boats, everything is as it was: the photos of the service, the yachts to choose from.

type Choice = { boats: PublicBoat[]; chosen: PublicBoat | null; choose: (id: string) => void };
const Context = createContext<Choice>({ boats: [], chosen: null, choose: () => {} });

const aed = new Intl.NumberFormat("en-AE");
const factsOf = (b: PublicBoat) =>
  [b.length, b.capacity ? `Up to ${b.capacity} guests` : "", b.pricePerHour ? `AED ${aed.format(b.pricePerHour)} / hour` : ""].filter(Boolean);

const noChanges = () => () => {};

/** Around the part of the page that follows the chosen boat; the first one is chosen to start with */
export function BoatChoiceProvider({ boats, children }: { boats: PublicBoat[]; children: React.ReactNode }) {
  const [picked, setPicked] = useState<string | null>(null);
  // from the list of services, a boat may come chosen: ?boat=… (read in the browser, so the page stays prerendered)
  const asked = useSyncExternalStore(
    noChanges,
    () => new URLSearchParams(window.location.search).get("boat"),
    () => null,
  );
  const id = picked ?? asked;
  const chosen = boats.find((b) => b.id === id) ?? boats[0] ?? null;
  return <Context value={{ boats, chosen, choose: setPicked }}>{children}</Context>;
}

/** The gallery: the photos of the chosen boat, or of the service while there is none (or it has no photos) */
export function ChosenGallery({ photos, ...props }: { name: string; photos: string[]; alts: Record<string, string>; aos: Aos; morph?: string; first?: boolean }) {
  const { chosen } = use(Context);
  const shown = chosen?.photos.length ? chosen.photos : photos;
  // a new boat starts at its first photo
  return <Gallery key={chosen?.id ?? "service"} {...props} name={chosen ? `${chosen.name}, ${props.name}` : props.name} photos={shown} />;
}

/** "Available boats": a card for each, to choose the one to book; nothing when the service has none */
export function BoatChooser() {
  const { boats, chosen, choose } = use(Context);
  if (!boats.length) return null;
  const pick = (i: number) => choose(boats[(i + boats.length) % boats.length].id);
  return (
    <div className="mt-7 border-t border-(--rule) pt-7">
      <p id="choose-boat" className="kicker text-(--accent)">
        Available boats · choose one
      </p>
      <div role="radiogroup" aria-labelledby="choose-boat" className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
        {boats.map((b, i) => {
          const on = b.id === chosen?.id;
          return (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => choose(b.id)}
              onKeyDown={(e) => {
                // arrows move the choice, as in any group of radio buttons
                const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
                if (!by) return;
                e.preventDefault();
                pick(i + by);
                (e.currentTarget.parentElement?.children[(i + by + boats.length) % boats.length] as HTMLElement | undefined)?.focus();
              }}
              className={`group flex items-center gap-3 rounded-[0.9rem] border p-2.5 text-left transition-[border-color,background-color,box-shadow] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) ${
                on ? "border-(--accent) bg-white shadow-[0_10px_30px_-18px_rgb(23_32_42/0.45)]" : "border-(--rule) hover:border-(--accent)/60 hover:bg-white/70"
              }`}
            >
              <span className="relative block h-14 w-20 shrink-0 overflow-hidden rounded-[0.6rem] bg-navy-deep/10">
                {(b.photos[0] ?? b.photo) && (
                  <Image src={b.photos[0] ?? b.photo} alt="" fill sizes="5rem" className="object-cover transition-[scale] duration-700 group-hover:scale-105" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium leading-snug">{b.name}</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-(--mute)">{factsOf(b).join(" · ") || "Ask us for the details"}</span>
              </span>
              <span
                aria-hidden
                className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${on ? "border-(--accent) bg-(--accent) text-white" : "border-(--rule)"}`}
              >
                {on && (
                  <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** "Book now" with the chosen boat already chosen in the form */
export function ChosenBookNow(props: { service: { slug: string; title: string }; yachts: string[]; chat: string }) {
  const { chosen } = use(Context);
  return <BookNow {...props} chosen={chosen?.name} />;
}
