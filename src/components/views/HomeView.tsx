import type { HomeData } from "@/lib/data/views";
import { AboutSection } from "@/components/home/AboutSection";
import { ArchivesSection } from "@/components/home/ArchivesSection";
import { ContactSection } from "@/components/home/ContactSection";
import { EmissionsSection } from "@/components/home/EmissionsSection";
import { HeroSection } from "@/components/home/HeroSection";
import { SupportSection } from "@/components/home/SupportSection";

/** Page d'accueil (site public et aperçu de l'administration). */
export function HomeView({ data }: { data: HomeData }) {
  const { texts, emissions, latest, contact, support } = data;
  return (
    <>
      <HeroSection intro={texts.homeIntro} />
      <EmissionsSection emissions={emissions} intro={texts.emissionsIntro} />
      <ArchivesSection latest={latest} intro={texts.archivesIntro} emptyText={texts.archivesEmpty} />
      <AboutSection paragraphs={texts.presentation} />
      <SupportSection support={support} />
      <ContactSection contact={contact} />
    </>
  );
}
