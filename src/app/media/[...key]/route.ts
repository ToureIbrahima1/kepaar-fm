import { isPublishedMedia } from "@/lib/media/access";
import { isMediaKey } from "@/lib/media/paths";
import { notFoundResponse, serveMedia } from "@/lib/media/serve";

/**
 * Adresse PUBLIQUE des fichiers téléversés (affiches, photos, audio).
 *
 * Un fichier n'est servi que s'il figure dans un contenu publié ET visible sur le site.
 * Un fichier de brouillon, retiré du site ou inutilisé répond 404 — y compris pour une
 * personne connectée (l'administration utilise `/admin/media/…`). L'adresse aléatoire
 * n'est pas la protection : c'est cette vérification côté serveur.
 */

// Cache court : un fichier retiré du site cesse d'être servi par les navigateurs en 5 minutes.
const PUBLIC_CACHE = "public, max-age=300";

async function handle(request: Request, params: Promise<{ key: string[] }>, withBody: boolean) {
  const key = (await params).key.join("/");
  if (!isMediaKey(key) || !(await isPublishedMedia(key))) return notFoundResponse();
  return serveMedia(request, key, { withBody, cacheControl: PUBLIC_CACHE });
}

export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  return handle(request, params, true);
}

export async function HEAD(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  return handle(request, params, false);
}
