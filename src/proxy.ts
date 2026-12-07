import { NextResponse, type NextRequest } from "next/server";
import { isPublishedEmissionSlug, isPublishedParticipantSlug } from "@/lib/data/slug-checks";

/**
 * Vrai code HTTP 404 pour les émissions et intervenants inexistants ou non publiés :
 * l'adresse est vérifiée ici, avant tout rendu, par une requête ciblée sur la base.
 * Une adresse inconnue est réécrite vers un chemin sans page : Next.js répond alors
 * sa page 404 (app/not-found.tsx) avec le statut 404, sans changer l'URL.
 *
 * SÉCURITÉ : ce fichier ne joue AUCUN rôle dans la protection de l'administration.
 * Sur Cloudflare, ce « proxy » Node.js est pris en charge par OpenNext à titre
 * expérimental ; `/admin` en est donc exclu. Chaque page, action serveur et route de
 * `/admin` vérifie elle-même la session et le droit en base (src/lib/admin/auth.ts),
 * ce que contrôle le test `tests/unit/admin-guards.test.ts`. Si ce proxy ne s'exécutait
 * pas, seules les adresses d'émissions et d'intervenants inconnues répondraient 200
 * (avec la page « introuvable ») au lieu de 404.
 */

const NOT_FOUND_PATH = "/__introuvable";

const checks: Record<string, (slug: string) => Promise<boolean>> = {
  emissions: isPublishedEmissionSlug,
  intervenants: isPublishedParticipantSlug,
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

  try {
    if (await check(slug)) return NextResponse.next();
  } catch (error) {
    // En cas de panne de la base, la page elle-même affichera l'erreur ou « introuvable ».
    console.error("Vérification d'adresse impossible :", error);
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
}

export const config = {
  matcher: ["/emissions/:slug", "/intervenants/:slug"],
};
