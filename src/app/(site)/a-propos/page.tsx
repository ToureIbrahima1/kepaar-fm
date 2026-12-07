import type { Metadata } from "next";
import { site } from "@/config/site";
import { publicQueries } from "@/lib/data/queries";
import { loadAboutData } from "@/lib/data/views";
import { AboutView } from "@/components/views/AboutView";

export async function generateMetadata(): Promise<Metadata> {
  const texts = await publicQueries.getTexts();
  const description = texts.presentation[0] ?? `${site.name}, ${site.frequency}.`;
  return {
    title: "À propos",
    description,
    openGraph: { title: `À propos | ${site.name}`, description },
    alternates: { canonical: "/a-propos" },
  };
}

export default async function AboutPage() {
  return <AboutView data={await loadAboutData(publicQueries)} />;
}
