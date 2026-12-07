import type { ArchiveItem } from "@/lib/archives/filter";
import { RecordingCards } from "@/components/recordings/RecordingCard";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Icon } from "@/components/ui/Icon";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Accueil : les derniers enregistrements publiés, ou un message honnête tant qu'il n'y en a aucun. */
export function ArchivesSection({ latest, intro, emptyText }: { latest: ArchiveItem[]; intro: string; emptyText: string }) {
  return (
    <Section id="archives" labelledBy="archives-title" tone="tint">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <SectionHeading id="archives-title" eyebrow="Réécouter" title="Archives audio">
          <p>{intro}</p>
          <ButtonLink href="/archives" variant="primary" icon="arrowRight" className="mt-8">
            Accéder aux archives audio
          </ButtonLink>
        </SectionHeading>

        {latest.length > 0 ? (
          <RecordingCards items={latest} />
        ) : (
          <div className="flex items-center gap-5 rounded-2xl border border-brand-blue/10 bg-white p-6 sm:p-8">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white">
              <Icon name="archive" className="size-7" />
            </span>
            <p className="text-sm leading-relaxed text-brand-ink/75 sm:text-base">{emptyText}</p>
          </div>
        )}
      </div>
    </Section>
  );
}
