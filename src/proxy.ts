import { NextResponse, type NextRequest } from "next/server";
import { isPublishedEmissionSlug, isPublishedParticipantSlug } from "@/lib/data/queries";

/**
 * Vrai code HTTP 404 pour les émissions et participants inexistants.
 *
 * Avec Cache Components, une page commence à être envoyée (code 200) avant que
 * son `notFound()` ne s'exécute. Next.js recommande donc de vérifier l'adresse
 * ici, avant tout rendu (doc : file-conventions/loading.md, « Status codes »).
 * Une adresse inconnue est réécrite vers un chemin sans page : Next.js répond
 * alors sa page 404 (app/not-found.tsx) avec le statut 404, sans changer l'URL.
 */

const NOT_FOUND_PATH = "/__introuvable";

const checks: Record<string, (slug: string) => Promise<boolean>> = {
  emissions: isPublishedEmissionSlug,
  participants: isPublishedParticipantSlug,
};

export async function proxy(request: NextRequest) {
  const [, section, rawSlug] = request.nextUrl.pathname.split("/");
  const check = checks[section];
  if (!check || !rawSlug) return NextResponse.next();

  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    slug = "";
  }

  if (await check(slug)) return NextResponse.next();
  return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
}

export const config = {
  matcher: ["/emissions/:slug", "/participants/:slug"],
};
