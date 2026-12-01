import type { Metadata } from "next";
import BoatManager from "@/components/studio/BoatManager";
import Heading from "@/components/studio/Heading";
import { MediaProvider } from "@/components/studio/media";
import { listBoats } from "@/lib/server/boats";
import { requireUser } from "@/lib/server/session";
import { getMedia, getSections } from "@/lib/server/studio";

export const instant = false;
export const metadata: Metadata = { title: "Boats" };

/** The boats under each service, with their status. Changes are live at once. */
export default async function Boats({ searchParams }: { searchParams: Promise<{ service?: string | string[]; status?: string | string[] }> }) {
  await requireUser("SEO");
  const [{ service, status }, sections, media, boats] = await Promise.all([searchParams, getSections(), getMedia(), listBoats()]);
  const services = sections["services.items"].value.items.map((s) => ({ slug: String(s.slug), title: String(s.title) }));
  return (
    <>
      <Heading title="Boats" text="Each service is a category: choose one, then add its boats and set their status. Only Available boats are shown on the website and offered when booking." />
      <MediaProvider media={Object.fromEntries(media.map((m) => [m.path, { id: m.id, alt: m.draftAlt ?? m.alt, decorative: m.decorative }]))}>
        <BoatManager services={services} initial={boats} start={Array.isArray(service) ? service[0] : service} status={Array.isArray(status) ? status[0] : status} />
      </MediaProvider>
    </>
  );
}
