import type { Metadata } from "next";
import BoatManager from "@/components/studio/BoatManager";
import Heading from "@/components/studio/Heading";
import { listBoats } from "@/lib/server/boats";
import { requireUser } from "@/lib/server/session";
import { getSections } from "@/lib/server/studio";

export const instant = false;
export const metadata: Metadata = { title: "Boats" };

/** The boats under each service, with their status. Changes are live at once. Alt text is left to the SEO studio. */
export default async function Boats({ searchParams }: { searchParams: Promise<{ service?: string | string[]; status?: string | string[] }> }) {
  await requireUser("ADMIN");
  const [{ service, status }, sections, boats] = await Promise.all([searchParams, getSections(), listBoats()]);
  const services = sections["services.items"].value.items.map((s) => ({ slug: String(s.slug), title: String(s.title) }));
  return (
    <>
      <Heading title="Boats" text="Each service is a category: choose one, then add its boats and set their status. Only Available boats are shown on the website and offered when booking." />
      <BoatManager services={services} initial={boats} start={Array.isArray(service) ? service[0] : service} status={Array.isArray(status) ? status[0] : status} />
    </>
  );
}
