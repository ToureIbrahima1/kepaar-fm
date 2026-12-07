import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { participantDisplayName } from "@/lib/domain/types";
import { publicQueries } from "@/lib/data/queries";
import { IntervenantView } from "@/components/views/IntervenantView";

export async function generateMetadata({ params }: PageProps<"/intervenants/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await publicQueries.getParticipantPage(slug);
  if (!page) return { title: "Intervenant introuvable" };
  const name = participantDisplayName(page.participant);
  // Description factuelle : uniquement ses rôles dans les émissions.
  const roles = page.participant.appearances
    .map(({ emission, roles }) => `${roles.join(", ")} de l’émission ${emission.title}`)
    .join(" ; ");
  const description = roles ? `${name} : ${roles}, sur ${site.name} (${site.frequency}).` : `${name}, intervenant de ${site.name}.`;
  return {
    title: name,
    description,
    alternates: { canonical: `/intervenants/${page.participant.slug}` },
    openGraph: { title: `${name} | ${site.name}`, description },
  };
}

export default async function IntervenantPage({ params }: PageProps<"/intervenants/[slug]">) {
  const { slug } = await params;
  const page = await publicQueries.getParticipantPage(slug);
  if (!page) notFound();
  return <IntervenantView participant={page.participant} recordings={page.recordings} />;
}
