import type { Metadata } from "next";
import { site } from "@/config/site";
import { publicQueries } from "@/lib/data/queries";
import { IntervenantsView } from "@/components/views/IntervenantsView";

export async function generateMetadata(): Promise<Metadata> {
  const description = `Les intervenants des émissions de ${site.name}, ${site.frequency}.`;
  return { title: "Nos intervenants", description, alternates: { canonical: "/intervenants" }, openGraph: { description } };
}

export default async function IntervenantsPage() {
  const [participants, texts] = await Promise.all([publicQueries.getPublishedParticipants(), publicQueries.getTexts()]);
  return <IntervenantsView participants={participants} intro={texts.intervenantsIntro} />;
}
