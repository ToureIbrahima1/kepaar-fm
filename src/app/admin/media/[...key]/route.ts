import { audit } from "@/lib/admin/audit";
import { currentUser } from "@/lib/admin/auth";
import { adminMediaDecision } from "@/lib/media/access";
import { isMediaKey } from "@/lib/media/paths";
import { notFoundResponse, serveMedia } from "@/lib/media/serve";

/**
 * Adresse PROTÉGÉE des fichiers téléversés, pour l'administration et les aperçus
 * (brouillons compris). Vérifications côté serveur, à chaque requête :
 * 1. session valide (sinon 401) ;
 * 2. droit `lire` sur un contenu qui utilise le fichier (sinon 404, refus journalisé).
 * Jamais mis en cache partagé, jamais indexé.
 */

const PRIVATE = { "X-Robots-Tag": "noindex, nofollow" };

async function handle(request: Request, params: Promise<{ key: string[] }>, withBody: boolean) {
  const user = await currentUser();
  if (!user) {
    return new Response("Connexion requise", { status: 401, headers: { "Cache-Control": "no-store", ...PRIVATE } });
  }
  const key = (await params).key.join("/");
  if (!isMediaKey(key)) return notFoundResponse(PRIVATE);
  const decision = await adminMediaDecision(user, key);
  if (decision !== "autorise") {
    if (decision === "refuse") {
      await audit({ user, action: "fichier.lire", entityType: "media", entityId: key, summary: "Accès à un fichier refusé : droits insuffisants", outcome: "refuse" });
    }
    return notFoundResponse(PRIVATE);
  }
  return serveMedia(request, key, { withBody, cacheControl: "private, no-store", extraHeaders: PRIVATE });
}

export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  return handle(request, params, true);
}

export async function HEAD(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  return handle(request, params, false);
}
