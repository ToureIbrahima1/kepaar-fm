import { AboutSection } from "@/components/home/AboutSection";
import { ArchivesSection } from "@/components/home/ArchivesSection";
import { ContactSection } from "@/components/home/ContactSection";
import { EmissionsSection } from "@/components/home/EmissionsSection";
import { HeroSection } from "@/components/home/HeroSection";
import { SupportSection } from "@/components/home/SupportSection";

export default function Home() {
  return (
    <>
      <HeroSection />
      <EmissionsSection />
      <ArchivesSection />
      <AboutSection />
      <SupportSection />
      <ContactSection />
    </>
  );
}
