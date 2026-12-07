import type { Metadata } from "next";
import { site } from "@/config/site";
import { publicQueries } from "@/lib/data/queries";
import { loadSupportData } from "@/lib/data/views";
import { SupportView } from "@/components/views/SupportView";

export const metadata: Metadata = {
  title: `Soutenir ${site.name}`,
  description: `Soutenir ${site.name} (${site.frequency}) par un don Wave ou Orange Money, par transfert depuis votre application.`,
  alternates: { canonical: "/soutenir" },
};

export default async function SupportPage() {
  return <SupportView data={await loadSupportData(publicQueries)} />;
}
