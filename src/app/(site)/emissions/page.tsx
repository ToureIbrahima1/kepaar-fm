import type { Metadata } from "next";
import { site } from "@/config/site";
import { publicQueries } from "@/lib/data/queries";
import { EmissionsView } from "@/components/views/EmissionsView";

export async function generateMetadata(): Promise<Metadata> {
  const emissions = await publicQueries.getPublishedEmissions();
  const titles = emissions.map((e) => e.title).join(", ");
  const description = `Les émissions de ${site.name}, ${site.frequency}${titles ? ` : ${titles}` : ""}.`;
  return { title: "Nos émissions", description, alternates: { canonical: "/emissions" }, openGraph: { description } };
}

export default async function EmissionsPage() {
  const [emissions, texts] = await Promise.all([publicQueries.getPublishedEmissions(), publicQueries.getTexts()]);
  return <EmissionsView emissions={emissions} intro={texts.emissionsIntro} />;
}
