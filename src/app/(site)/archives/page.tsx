import type { Metadata } from "next";
import { site } from "@/config/site";
import { publicQueries } from "@/lib/data/queries";
import { ArchivesView } from "@/components/views/ArchivesView";

export const metadata: Metadata = {
  title: "Archives audio",
  description: `Les enregistrements des émissions de ${site.name} (${site.frequency}), à réécouter en ligne.`,
  alternates: { canonical: "/archives" },
};

export default async function ArchivesPage() {
  const [archive, texts] = await Promise.all([publicQueries.getArchive(), publicQueries.getTexts()]);
  return <ArchivesView archive={archive} intro={texts.archivesIntro} emptyText={texts.archivesEmpty} />;
}
