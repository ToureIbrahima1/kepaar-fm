import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userWith } from "@/lib/admin/auth";
import { can, type Area } from "@/lib/admin/permissions";
import { previewQueries } from "@/lib/data/queries";
import { loadAboutData, loadContactData, loadHomeData, loadSupportData } from "@/lib/data/views";
import { Denied } from "@/components/admin/ui";
import { AboutView } from "@/components/views/AboutView";
import { ArchivesView } from "@/components/views/ArchivesView";
import { ContactView } from "@/components/views/ContactView";
import { EmissionView } from "@/components/views/EmissionView";
import { EmissionsView } from "@/components/views/EmissionsView";
import { HomeView } from "@/components/views/HomeView";
import { IntervenantView } from "@/components/views/IntervenantView";
import { IntervenantsView } from "@/components/views/IntervenantsView";
import { SupportView } from "@/components/views/SupportView";

export const metadata: Metadata = { title: "Aperçu", robots: { index: false, follow: false } };

const AREA: Record<string, Area> = {
  "": "textes",
  "a-propos": "textes",
  emissions: "emission",
  intervenants: "intervenant",
  archives: "enregistrement",
  contact: "contact",
  soutenir: "soutien",
};

/** Mêmes vues que le site public, alimentées par les versions de travail. */
export default async function PreviewPage({ params }: PageProps<"/admin/apercu/[[...chemin]]">) {
  const [section = "", slug, ...rest] = (await params).chemin ?? [];
  const area = AREA[section];
  if (!area || rest.length > 0) notFound();
  const { user, allowed } = await userWith(area, "lire");
  if (!allowed) return <div className="p-6"><Denied /></div>;
  const q = previewQueries((a) => can(user.role, a, "lire"));

  if (slug) {
    if (section === "emissions") {
      const page = await q.getEmissionPage(slug);
      if (!page) notFound();
      return <EmissionView emission={page.emission} recordings={page.recordings} />;
    }
    if (section === "intervenants") {
      const page = await q.getParticipantPage(slug);
      if (!page) notFound();
      return <IntervenantView participant={page.participant} recordings={page.recordings} />;
    }
    notFound();
  }

  switch (section) {
    case "":
      return <HomeView data={await loadHomeData(q)} />;
    case "a-propos":
      return <AboutView data={await loadAboutData(q)} />;
    case "emissions": {
      const [emissions, texts] = await Promise.all([q.getPublishedEmissions(), q.getTexts()]);
      return <EmissionsView emissions={emissions} intro={texts.emissionsIntro} />;
    }
    case "intervenants": {
      const [participants, texts] = await Promise.all([q.getPublishedParticipants(), q.getTexts()]);
      return <IntervenantsView participants={participants} intro={texts.intervenantsIntro} />;
    }
    case "archives": {
      const [archive, texts] = await Promise.all([q.getArchive(), q.getTexts()]);
      return <ArchivesView archive={archive} intro={texts.archivesIntro} emptyText={texts.archivesEmpty} />;
    }
    case "contact":
      return <ContactView data={await loadContactData(q)} />;
    case "soutenir":
      return <SupportView data={await loadSupportData(q)} />;
  }
  notFound();
}
