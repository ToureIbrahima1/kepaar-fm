import type { Metadata } from "next";
import { site } from "@/config/site";
import { publicQueries } from "@/lib/data/queries";
import { loadContactData } from "@/lib/data/views";
import { ContactView } from "@/components/views/ContactView";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contacter ${site.name}, ${site.frequency}, à ${site.location.city} (${site.location.country}) : téléphone, WhatsApp, e-mail, Facebook et Telegram.`,
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  return <ContactView data={await loadContactData(publicQueries)} />;
}
