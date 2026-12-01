import type { Metadata } from "next";
import ServiceManager from "@/components/admin/ServiceManager";
import Heading from "@/components/studio/Heading";
import { requireUser } from "@/lib/server/session";
import { getSections } from "@/lib/server/studio";
import { sectionByKey } from "@/lib/studio/fields";

export const instant = false;
export const metadata: Metadata = { title: "Services" };

/**
 * The services on the website. The admin's changes are published at once.
 * No MediaProvider here: alt text is SEO work, done in the SEO studio, so the pictures show no alt text field.
 */
export default async function Services() {
  await requireUser("ADMIN");
  const section = sectionByKey("services.items")!;
  const sections = await getSections();
  return (
    <>
      <Heading title="Services" text="Add, edit, reorder or delete the services on the website. Every change goes live as soon as you save it." />
      <ServiceManager fields={section.fields} initial={sections["services.items"].value} />
    </>
  );
}
