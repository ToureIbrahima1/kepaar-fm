import type { ImageAsset } from "@/lib/domain/types";

/**
 * Recherche, filtres et tri des archives audio.
 * Fonctions pures, utilisables côté serveur et dans le navigateur.
 * Les filtres sont repris dans l'adresse (liens partageables) :
 *   /archives?q=…&emission=al-fatawa&intervenant=ahmed-lo&theme=…&tri=ancien
 */

/** Enregistrement publié, prêt à afficher (données sérialisables uniquement). */
export type ArchiveItem = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  /** AAAA-MM-JJ */
  broadcastDate: string;
  /** Durée réelle, si connue. */
  durationSeconds?: number;
  /** Fichier audio, absent tant qu'il n'a pas été importé. */
  audioSrc?: string;
  topics: string[];
  emission: { slug: string; title: string; cover?: ImageAsset };
  /** `role` : rôle dans l'émission, seulement si la personne en fait partie. */
  participants: { slug: string; name: string; role?: string }[];
  /** Texte de recherche normalisé (minuscules, sans accents). */
  searchText: string;
};

export type ArchiveEmission = {
  slug: string;
  title: string;
  cover?: ImageAsset;
  lineup: { slug: string; name: string; role: string }[];
  /** Nombre réel d'enregistrements publiés. */
  count: number;
};

export type ArchiveData = {
  items: ArchiveItem[];
  emissions: ArchiveEmission[];
  participants: { slug: string; name: string }[];
  /** Thèmes réellement utilisés ; vide = aucun filtre par thème affiché. */
  topics: string[];
};

export type ArchiveSort = "recent" | "ancien";

export type ArchiveFilters = {
  q: string;
  emission: string;
  intervenant: string;
  theme: string;
  tri: ArchiveSort;
};

export const EMPTY_FILTERS: ArchiveFilters = { q: "", emission: "", intervenant: "", theme: "", tri: "recent" };

/** « Éducation » → « education » : recherche insensible à la casse et aux accents. */
export function normalizeForSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type ParamsLike = { get(name: string): string | null };

/**
 * Lit les filtres depuis l'adresse. Une valeur inconnue (émission, intervenant,
 * thème absents des données réelles) est ignorée plutôt que d'afficher un état incohérent.
 */
export function parseArchiveFilters(params: ParamsLike, data: Omit<ArchiveData, "items">): ArchiveFilters {
  const pick = (name: string, allowed: string[]) => {
    const value = params.get(name)?.trim() ?? "";
    return allowed.includes(value) ? value : "";
  };
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    emission: pick("emission", data.emissions.map((e) => e.slug)),
    intervenant: pick("intervenant", data.participants.map((p) => p.slug)),
    theme: pick("theme", data.topics),
    tri: params.get("tri") === "ancien" ? "ancien" : "recent",
  };
}

/** Adresse correspondant aux filtres (paramètres vides ou par défaut omis). */
export function serializeArchiveFilters(filters: ArchiveFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.emission) params.set("emission", filters.emission);
  if (filters.intervenant) params.set("intervenant", filters.intervenant);
  if (filters.theme) params.set("theme", filters.theme);
  if (filters.tri !== "recent") params.set("tri", filters.tri);
  return params.toString();
}

export function hasActiveFilters(filters: ArchiveFilters): boolean {
  return Boolean(filters.q.trim() || filters.emission || filters.intervenant || filters.theme);
}

/** Applique recherche (tous les mots), filtres et tri chronologique. */
export function filterArchive(items: ArchiveItem[], filters: ArchiveFilters): ArchiveItem[] {
  const words = normalizeForSearch(filters.q).split(" ").filter(Boolean);
  const result = items.filter(
    (item) =>
      (!filters.emission || item.emission.slug === filters.emission) &&
      (!filters.intervenant || item.participants.some((p) => p.slug === filters.intervenant)) &&
      (!filters.theme || item.topics.includes(filters.theme)) &&
      words.every((word) => item.searchText.includes(word)),
  );
  const direction = filters.tri === "ancien" ? 1 : -1;
  return result.sort(
    (a, b) =>
      direction * a.broadcastDate.localeCompare(b.broadcastDate) || a.title.localeCompare(b.title, "fr"),
  );
}

const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Regroupe par mois de diffusion, dans l'ordre déjà trié : « Mars 2026 ». */
export function groupByMonth(items: ArchiveItem[]): { key: string; label: string; items: ArchiveItem[] }[] {
  const groups: { key: string; label: string; items: ArchiveItem[] }[] = [];
  for (const item of items) {
    const key = item.broadcastDate.slice(0, 7);
    let group = groups.at(-1);
    if (!group || group.key !== key) {
      const label = monthFormatter.format(new Date(`${key}-01T00:00:00Z`));
      group = { key, label: label.charAt(0).toUpperCase() + label.slice(1), items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

/** 75 → « 1:15 », 3725 → « 1:02:05 ». Sans valeur connue : « —:— ». */
export function formatClock(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return "—:—";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
