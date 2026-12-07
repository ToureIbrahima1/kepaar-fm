import type { ArchiveData } from "@/lib/archives/filter";
import { ArchiveBrowser } from "@/components/archives/ArchiveBrowser";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

/** Archives audio (site public et aperçu). Sans enregistrement publié : message honnête, aucune fausse lecture. */
export function ArchivesView({ archive, intro, emptyText }: { archive: ArchiveData; intro: string; emptyText: string }) {
  return (
    <>
      <PageHero eyebrow="Réécouter" title="Archives audio">
        <p>{intro}</p>
      </PageHero>
      <Section>
        <ArchiveBrowser data={archive} emptyText={emptyText} />
      </Section>
    </>
  );
}
