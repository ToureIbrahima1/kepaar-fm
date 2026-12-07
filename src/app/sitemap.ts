import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { publicQueries } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

/** Plan du site : pages fixes et contenus publiés uniquement. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [emissions, participants] = await Promise.all([
    publicQueries.getPublishedEmissions(),
    publicQueries.getPublishedParticipants(),
  ]);
  const fixed = ["", "/a-propos", "/emissions", "/intervenants", "/archives", "/soutenir", "/contact"];
  return [
    ...fixed.map((path) => ({ url: `${site.url}${path}` })),
    ...emissions.map((e) => ({ url: `${site.url}/emissions/${e.slug}` })),
    ...participants.map((p) => ({ url: `${site.url}/intervenants/${p.slug}` })),
  ];
}
