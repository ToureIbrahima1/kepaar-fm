/**
 * Rôles et permissions de l'administration (module pur, sans dépendance : testé tel quel).
 *
 * Toute action est vérifiée CÔTÉ SERVEUR avec `can()` ; l'interface ne fait que masquer
 * ce qui n'est pas permis. Un refus est inscrit au journal.
 */

export const ROLES = ["administrateur", "editeur", "contributeur", "soutien", "contacts"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  administrateur: "Administrateur",
  editeur: "Éditeur",
  contributeur: "Contributeur",
  soutien: "Responsable du soutien",
  contacts: "Responsable des contacts",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  administrateur: "Tous les droits, dont la gestion des comptes, le journal et les sauvegardes.",
  editeur: "Crée, modifie, publie, dépublie et supprime les émissions, intervenants, archives et textes du site.",
  contributeur: "Prépare des brouillons (émissions, intervenants, archives, textes) sans pouvoir publier ni supprimer.",
  soutien: "Modifie et publie la rubrique « Soutenir » (texte et numéros de dons).",
  contacts: "Modifie et publie les coordonnées de la radio (téléphone, WhatsApp, e-mail, réseaux).",
};

/** Domaines gérés dans l'administration. */
export type Area =
  | "emission"
  | "intervenant"
  | "enregistrement"
  | "textes"
  | "contact"
  | "soutien"
  | "comptes"
  | "journal"
  | "sauvegardes";

/**
 * `lire` : voir et prévisualiser ; `brouillon` : créer et enregistrer un brouillon ;
 * `publier` : publier, dépublier, abandonner un brouillon ; `supprimer` : supprimer.
 */
export type Action = "lire" | "brouillon" | "publier" | "supprimer";

const ALL: Action[] = ["lire", "brouillon", "publier", "supprimer"];
const EDIT: Action[] = ["lire", "brouillon", "publier"];
const DRAFT: Action[] = ["lire", "brouillon"];

const MATRIX: Record<Role, Partial<Record<Area, Action[]>>> = {
  administrateur: {
    emission: ALL,
    intervenant: ALL,
    enregistrement: ALL,
    textes: EDIT,
    contact: EDIT,
    soutien: EDIT,
    comptes: ALL,
    journal: ["lire"],
    sauvegardes: ["lire"],
  },
  editeur: { emission: ALL, intervenant: ALL, enregistrement: ALL, textes: EDIT, journal: ["lire"] },
  contributeur: { emission: DRAFT, intervenant: DRAFT, enregistrement: DRAFT, textes: DRAFT },
  soutien: { soutien: EDIT },
  contacts: { contact: EDIT },
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: Role, area: Area, action: Action): boolean {
  return MATRIX[role]?.[area]?.includes(action) ?? false;
}

/** Domaines visibles par un rôle (menu de l'administration). */
export function areasFor(role: Role): Area[] {
  return (Object.keys(MATRIX[role]) as Area[]).filter((area) => can(role, area, "lire"));
}

/** Tableau des droits, pour l'écran « Comptes » (lecture seule). */
export function permissionTable(): { role: Role; area: Area; actions: Action[] }[] {
  return ROLES.flatMap((role) =>
    (Object.entries(MATRIX[role]) as [Area, Action[]][]).map(([area, actions]) => ({ role, area, actions })),
  );
}
