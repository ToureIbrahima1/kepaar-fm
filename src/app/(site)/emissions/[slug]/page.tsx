import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { participantDisplayName } from "@/lib/domain/types";
import { publicQueries } from "@/lib/data/queries";
import { EmissionView } from "@/components/views/EmissionView";

export async function generateMetadata({ params }: PageProps<"/emissions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await publicQueries.getEmissionPage(slug);
  if (!page) return { title: "Émission introuvable" };
  const { emission } = page;
  // Description factuelle, construite uniquement à partir des données fournies.
  const lineup = emission.lineup.map(({ participant, role }) => `${participantDisplayName(participant)} (${role})`).join(", ");
  const description =
    emission.description ?? `${emission.title}, émission de ${site.name} (${site.frequency})${lineup ? ` avec ${lineup}` : ""}.`;
  return {
    title: emission.title,
    description,
    alternates: { canonical: `/emissions/${emission.slug}` },
    openGraph: {
      title: `${emission.title} | ${site.name}`,
      description,
      ...(emission.cover
        ? { images: [{ url: emission.cover.src, width: emission.cover.width, height: emission.cover.height, alt: emission.cover.alt }] }
        : {}),
    },
  };
}

export default async function EmissionPage({ params }: PageProps<"/emissions/[slug]">) {
  const { slug } = await params;
  const page = await publicQueries.getEmissionPage(slug);
  if (!page) notFound();
  return <EmissionView emission={page.emission} recordings={page.recordings} />;
}
