"use server";

import { refresh, updateTag } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { CONTENT_TAG } from "@/lib/data/source";
import type { EntryType, SettingKey } from "@/lib/data/store";
import { audit } from "@/lib/admin/audit";
import { closeSessionsOf, currentUser, login, logout, openSession, PermissionError, requirePermission, requireUser } from "@/lib/admin/auth";
import {
  adminList,
  BlockedError,
  discardSetting,
  ENTRY_LABELS,
  entryTitle,
  NotFoundError,
  runEntryCommand,
  saveAppearances,
  saveEntry,
  saveSetting,
  type EntryCommand,
} from "@/lib/admin/content";
import {
  parseContact,
  parseEmission,
  parseIntervenant,
  parseRecording,
  parseSupport,
  parseTexts,
  type FieldErrors,
} from "@/lib/admin/forms";
import { hashPassword, isValidEmail, normalizeEmail, passwordProblem, verifyPassword } from "@/lib/admin/password";
import { can, isRole, type Area } from "@/lib/admin/permissions";
import {
  consumeToken,
  countActiveAdmins,
  createAccountToken,
  createUser,
  deleteUser,
  emailTaken,
  findValidToken,
  getUser,
  getUserForLogin,
  setPasswordHash,
  updateUser,
} from "@/lib/admin/users";
import type { EmissionData, IntervenantData } from "@/lib/data/entities";

/**
 * Actions serveur de l'administration. Chacune :
 * 1. vérifie le droit de la personne connectée CÔTÉ SERVEUR (jamais seulement l'interface) ;
 * 2. valide les données reçues ;
 * 3. inscrit l'opération au journal (y compris les refus) ;
 * 4. rafraîchit le site public si la version publiée a changé.
 */

export type FormState = {
  ok?: boolean;
  message?: string;
  error?: string;
  errors?: FieldErrors;
  /** Lien à usage unique à transmettre (montré une seule fois). */
  link?: string;
  /** Identifiant créé (pour rediriger vers la fiche). */
  id?: string;
};

const AREA: Record<EntryType, Area> = { emission: "emission", intervenant: "intervenant", enregistrement: "enregistrement" };
const ADMIN_PATH: Record<EntryType, string> = { emission: "emissions", intervenant: "intervenants", enregistrement: "archives" };

async function failure(error: unknown): Promise<FormState> {
  // Les redirections de Next.js doivent continuer leur chemin.
  unstable_rethrow(error);
  // Refus (déjà journalisé par requirePermission) et cas prévus : message clair.
  if (error instanceof PermissionError || error instanceof NotFoundError || error instanceof BlockedError) return { error: error.message };
  console.error("Erreur dans l'administration :", error);
  // Erreur imprévue : inscrite au journal (sans détail technique ni donnée saisie).
  try {
    const user = await currentUser();
    const name = error instanceof Error ? error.name : "Erreur";
    await audit({ user, action: "erreur", summary: `Opération interrompue par une erreur (${name})`, outcome: "echec" });
  } catch {
    // Le journal lui-même est indisponible : l'erreur reste dans les journaux du serveur.
  }
  return { error: "L’opération n’a pas pu aboutir. Réessayez ; si le problème continue, contactez l’administrateur." };
}

const isPublishIntent = (fd: FormData) => fd.get("intent") === "publier";
const idOf = (fd: FormData) => {
  const id = fd.get("id");
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(id) ? id : null;
};

/* ------------------------------ Émissions, intervenants, archives ------------------------------ */

async function saveEntryAction<T>(type: EntryType, fd: FormData, parse: () => Promise<{ ok: true; data: T } | { ok: false; errors: FieldErrors }>): Promise<FormState> {
  const publish = isPublishIntent(fd);
  const id = idOf(fd);
  try {
    const user = await requirePermission(AREA[type], publish ? "publier" : "brouillon", id ?? undefined);
    const parsed = await parse();
    if (!parsed.ok) return { errors: parsed.errors, error: "Le formulaire contient des erreurs : corrigez les champs indiqués." };
    const result = await saveEntry({ type, id, data: parsed.data, publish, user });
    const title = entryTitle(type, parsed.data);
    await audit({
      user,
      action: `${type}.${publish ? "publier" : "brouillon"}`,
      entityType: type,
      entityId: result.id,
      summary: `${result.created ? "Création" : "Modification"} de l’${ENTRY_LABELS[type]} « ${title} »${publish ? " (publication)" : " (brouillon)"}`,
    });
    if (publish) updateTag(CONTENT_TAG);
    refresh();
    if (result.created) redirect(`/admin/${ADMIN_PATH[type]}/${result.id}?enregistre=${publish ? "publie" : "brouillon"}`);
    return {
      ok: true,
      id: result.id,
      message: publish ? "Publié : le site public est à jour." : "Brouillon enregistré. Le site public n’a pas changé.",
    };
  } catch (error) {
    return failure(error);
  }
}

export async function saveEmissionAction(_: FormState, fd: FormData): Promise<FormState> {
  return saveEntryAction("emission", fd, async () => {
    const participants = await adminList<IntervenantData>("intervenant");
    return parseEmission(fd, new Set(participants.map((p) => p.id)));
  });
}

export async function saveIntervenantAction(_: FormState, fd: FormData): Promise<FormState> {
  return saveEntryAction("intervenant", fd, async () => parseIntervenant(fd));
}

export async function saveRecordingAction(_: FormState, fd: FormData): Promise<FormState> {
  return saveEntryAction("enregistrement", fd, async () => {
    const [emissions, participants] = await Promise.all([adminList<EmissionData>("emission"), adminList<IntervenantData>("intervenant")]);
    return parseRecording(fd, { emissionIds: new Set(emissions.map((e) => e.id)), participantIds: new Set(participants.map((p) => p.id)) });
  });
}

const COMMAND_ACTION: Record<EntryCommand, "publier" | "supprimer"> = {
  publier: "publier",
  depublier: "publier",
  abandonner: "publier",
  supprimer: "supprimer",
};
const COMMAND_DONE: Record<EntryCommand, string> = {
  publier: "Publié : le site public est à jour.",
  depublier: "Retiré du site public. Le contenu est conservé en brouillon.",
  abandonner: "Modifications abandonnées : la version publiée est conservée.",
  supprimer: "Supprimé.",
};

const COMMAND_VERB: Record<EntryCommand, string> = {
  publier: "Publication",
  depublier: "Retrait du site",
  abandonner: "Abandon des modifications",
  supprimer: "Suppression",
};

export async function entryCommandAction(_: FormState, fd: FormData): Promise<FormState> {
  const type = fd.get("type");
  const command = fd.get("command");
  const id = idOf(fd);
  if ((type !== "emission" && type !== "intervenant" && type !== "enregistrement") || !id) return { error: "Demande invalide." };
  if (command !== "publier" && command !== "depublier" && command !== "abandonner" && command !== "supprimer") return { error: "Demande invalide." };
  try {
    const user = await requirePermission(AREA[type], COMMAND_ACTION[command], id);
    const { title, wasPublished } = await runEntryCommand(type, id, command, user);
    await audit({ user, action: `${type}.${command}`, entityType: type, entityId: id, summary: `${COMMAND_VERB[command]} : ${ENTRY_LABELS[type]} « ${title} »` });
    if (wasPublished || command === "publier") updateTag(CONTENT_TAG);
    refresh();
    if (command === "supprimer") redirect(`/admin/${ADMIN_PATH[type]}?supprime=1`);
    // Recharge le formulaire avec la version publiée rétablie.
    if (command === "abandonner") redirect(`/admin/${ADMIN_PATH[type]}/${id}?abandonne=${Date.now()}`);
    return { ok: true, message: COMMAND_DONE[command] };
  } catch (error) {
    return failure(error);
  }
}

/** Émissions et rôles d'un intervenant, modifiés depuis sa fiche. */
export async function saveAppearancesAction(_: FormState, fd: FormData): Promise<FormState> {
  const id = idOf(fd);
  if (!id) return { error: "Demande invalide." };
  const publish = isPublishIntent(fd);
  try {
    const user = await requirePermission("emission", publish ? "publier" : "brouillon", id);
    const emissions = new Set((await adminList<EmissionData>("emission")).map((e) => e.id));
    const ids = fd.getAll("emissionId").map(String);
    const roles = fd.getAll("role").map((r) => String(r).trim());
    const links: { emissionId: string; role: string }[] = [];
    for (let i = 0; i < ids.length; i++) {
      if (!ids[i]) continue;
      if (!emissions.has(ids[i])) return { error: "Une émission sélectionnée n’existe plus." };
      if (!roles[i]) return { errors: { appearances: "Indiquez le rôle pour chaque émission." }, error: "Indiquez le rôle pour chaque émission." };
      if (roles[i].length > 60) return { errors: { appearances: "Rôle : 60 caractères au maximum." }, error: "Rôle trop long." };
      if (!links.some((l) => l.emissionId === ids[i] && l.role === roles[i])) links.push({ emissionId: ids[i], role: roles[i] });
    }
    const changed = await saveAppearances(id, links, publish, user);
    if (changed.length === 0) return { ok: true, message: "Aucun changement." };
    await audit({
      user,
      action: `emission.${publish ? "publier" : "brouillon"}`,
      entityType: "emission",
      entityId: id,
      summary: `Rôles de l’intervenant ${id} modifiés dans : ${changed.join(", ")}${publish ? " (publié)" : " (brouillon)"}`,
    });
    if (publish) updateTag(CONTENT_TAG);
    refresh();
    return {
      ok: true,
      message: publish
        ? `Publié : ${changed.join(", ")}.`
        : `Enregistré en brouillon dans : ${changed.join(", ")}. Publiez ces émissions pour mettre à jour le site.`,
    };
  } catch (error) {
    return failure(error);
  }
}

/* ------------------------------ Contenus uniques ------------------------------ */

const SETTING_LABEL: Record<SettingKey, string> = { textes: "textes du site", contact: "coordonnées", soutien: "rubrique « Soutenir »" };

async function saveSettingAction<T>(key: SettingKey, fd: FormData, parse: () => { ok: true; data: T } | { ok: false; errors: FieldErrors }): Promise<FormState> {
  const publish = isPublishIntent(fd);
  try {
    const user = await requirePermission(key, publish ? "publier" : "brouillon");
    const parsed = parse();
    if (!parsed.ok) return { errors: parsed.errors, error: "Le formulaire contient des erreurs : corrigez les champs indiqués." };
    await saveSetting(key, parsed.data, publish, user);
    await audit({ user, action: `${key}.${publish ? "publier" : "brouillon"}`, entityType: key, summary: `Modification des ${SETTING_LABEL[key]}${publish ? " (publication)" : " (brouillon)"}` });
    if (publish) updateTag(CONTENT_TAG);
    refresh();
    return { ok: true, message: publish ? "Publié : le site public est à jour." : "Brouillon enregistré. Le site public n’a pas changé." };
  } catch (error) {
    return failure(error);
  }
}

export async function saveTextsAction(_: FormState, fd: FormData) {
  return saveSettingAction("textes", fd, () => parseTexts(fd));
}
export async function saveContactAction(_: FormState, fd: FormData) {
  return saveSettingAction("contact", fd, () => parseContact(fd));
}
export async function saveSupportAction(_: FormState, fd: FormData) {
  return saveSettingAction("soutien", fd, () => parseSupport(fd));
}

export async function discardSettingAction(_: FormState, fd: FormData): Promise<FormState> {
  const key = fd.get("key");
  if (key !== "textes" && key !== "contact" && key !== "soutien") return { error: "Demande invalide." };
  try {
    const user = await requirePermission(key, "publier");
    await discardSetting(key, user);
    refresh();
    await audit({ user, action: `${key}.abandonner`, entityType: key, summary: `Brouillon des ${SETTING_LABEL[key]} abandonné` });
    redirect(`/admin/contenus/${key}?abandonne=${Date.now()}`);
  } catch (error) {
    return failure(error);
  }
}

/* ------------------------------ Connexion et compte ------------------------------ */

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const result = await login(String(fd.get("email") ?? ""), String(fd.get("password") ?? ""));
  if (!result.ok) return { error: result.error };
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

/** Choix du mot de passe avec un lien d'invitation ou de réinitialisation. */
export async function setPasswordWithTokenAction(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? "");
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const found = await findValidToken(token);
  if (!found) return { error: "Ce lien n’est plus valable (déjà utilisé ou expiré). Demandez un nouveau lien à un administrateur." };
  const problem = passwordProblem(password, found.user.email);
  if (problem) return { errors: { password: problem }, error: problem };
  if (password !== confirm) return { errors: { confirm: "Les deux mots de passe ne correspondent pas." }, error: "Les deux mots de passe ne correspondent pas." };
  if (!(await consumeToken(found.hash))) return { error: "Ce lien vient d’être utilisé. Demandez un nouveau lien à un administrateur." };
  await setPasswordHash(found.user.id, await hashPassword(password));
  await audit({ user: found.user, action: found.purpose === "invitation" ? "compte.activer" : "compte.reinitialiser", entityType: "comptes", entityId: found.user.id, summary: "Mot de passe choisi avec un lien à usage unique" });
  await openSession(found.user);
  redirect("/admin");
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(fd.get("current") ?? "");
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const found = await getUserForLogin(user.email);
  if (!found || !(await verifyPassword(current, found.passwordHash))) {
    await audit({ user, action: "compte.mot-de-passe", entityType: "comptes", entityId: user.id, summary: "Changement refusé : mot de passe actuel incorrect", outcome: "echec" });
    return { errors: { current: "Mot de passe actuel incorrect." }, error: "Mot de passe actuel incorrect." };
  }
  const problem = passwordProblem(password, user.email);
  if (problem) return { errors: { password: problem }, error: problem };
  if (password !== confirm) return { errors: { confirm: "Les deux mots de passe ne correspondent pas." }, error: "Les deux mots de passe ne correspondent pas." };
  await setPasswordHash(user.id, await hashPassword(password));
  await audit({ user, action: "compte.mot-de-passe", entityType: "comptes", entityId: user.id, summary: "Mot de passe modifié (toutes les sessions ont été fermées)" });
  await openSession(user);
  return { ok: true, message: "Mot de passe modifié. Vos autres sessions ont été fermées." };
}

/* ------------------------------ Comptes (administrateurs) ------------------------------ */

function linkFor(token: string) {
  return `/admin/reinitialisation/${token}`;
}

export async function createUserAction(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const admin = await requirePermission("comptes", "brouillon");
    const email = normalizeEmail(String(fd.get("email") ?? ""));
    const displayName = String(fd.get("displayName") ?? "").trim();
    const role = fd.get("role");
    const errors: FieldErrors = {};
    if (!isValidEmail(email)) errors.email = "Adresse e-mail invalide.";
    else if (await emailTaken(email)) errors.email = "Un compte existe déjà avec cette adresse.";
    if (!displayName || displayName.length > 80) errors.displayName = "Indiquez le nom de la personne (80 caractères au maximum).";
    if (!isRole(role)) errors.role = "Choisissez un rôle.";
    if (Object.keys(errors).length > 0 || !isRole(role)) return { errors, error: "Le formulaire contient des erreurs." };
    const id = await createUser({ email, displayName, role }, admin.id);
    const token = await createAccountToken(id, "invitation", admin.id);
    await audit({ user: admin, action: "compte.creer", entityType: "comptes", entityId: id, summary: `Compte créé pour ${displayName} <${email}> (rôle : ${role}), lien d’invitation généré` });
    return { ok: true, id, link: linkFor(token), message: "Compte créé. Transmettez ce lien d’invitation à la personne, par un moyen sûr : il n’est affiché qu’une fois et reste valable 7 jours." };
  } catch (error) {
    return failure(error);
  }
}

export async function updateUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const id = idOf(fd);
  if (!id) return { error: "Demande invalide." };
  try {
    const admin = await requirePermission("comptes", "brouillon", id);
    const target = await getUser(id);
    if (!target) return { error: "Ce compte n’existe plus." };
    const displayName = String(fd.get("displayName") ?? "").trim();
    const role = fd.get("role");
    const active = fd.get("active") === "on";
    if (!displayName || displayName.length > 80) return { errors: { displayName: "Indiquez le nom (80 caractères au maximum)." }, error: "Le formulaire contient des erreurs." };
    if (!isRole(role)) return { errors: { role: "Choisissez un rôle." }, error: "Le formulaire contient des erreurs." };
    const losesAdmin = target.role === "administrateur" && target.active && (role !== "administrateur" || !active);
    if (losesAdmin && (await countActiveAdmins()) <= 1) return { error: "Impossible : il doit rester au moins un administrateur actif." };
    await updateUser(id, { displayName, role, active });
    if (role !== target.role || !active) await closeSessionsOf(id);
    refresh();
    await audit({
      user: admin,
      action: "compte.modifier",
      entityType: "comptes",
      entityId: id,
      summary: `Compte ${target.email} : rôle ${target.role} → ${role}, ${active ? "actif" : "désactivé"}`,
    });
    return { ok: true, message: "Compte mis à jour." };
  } catch (error) {
    return failure(error);
  }
}

/** Récupération de compte : un administrateur génère un lien de réinitialisation. */
export async function resetLinkAction(_: FormState, fd: FormData): Promise<FormState> {
  const id = idOf(fd);
  if (!id) return { error: "Demande invalide." };
  try {
    const admin = await requirePermission("comptes", "brouillon", id);
    const target = await getUser(id);
    if (!target) return { error: "Ce compte n’existe plus." };
    const purpose = target.hasPassword ? "reinitialisation" : "invitation";
    const token = await createAccountToken(id, purpose, admin.id);
    await audit({ user: admin, action: `compte.lien-${purpose}`, entityType: "comptes", entityId: id, summary: `Lien de ${purpose} généré pour ${target.email}` });
    return {
      ok: true,
      link: linkFor(token),
      message: `Lien généré. Transmettez-le à ${target.displayName} par un moyen sûr : il n’est affiché qu’une fois et reste valable ${purpose === "invitation" ? "7 jours" : "24 heures"}. Les liens précédents ne fonctionnent plus.`,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const id = idOf(fd);
  if (!id) return { error: "Demande invalide." };
  try {
    const admin = await requirePermission("comptes", "supprimer", id);
    if (id === admin.id) return { error: "Vous ne pouvez pas supprimer votre propre compte." };
    const target = await getUser(id);
    if (!target) return { error: "Ce compte n’existe plus." };
    if (target.role === "administrateur" && target.active && (await countActiveAdmins()) <= 1) return { error: "Impossible : il doit rester au moins un administrateur actif." };
    await deleteUser(id);
    await audit({ user: admin, action: "compte.supprimer", entityType: "comptes", entityId: id, summary: `Compte supprimé : ${target.displayName} <${target.email}>` });
  } catch (error) {
    return failure(error);
  }
  redirect("/admin/comptes?supprime=1");
}

/* ------------------------------ Fichiers ------------------------------ */

export async function cleanupOrphansAction(): Promise<FormState> {
  try {
    const admin = await requirePermission("sauvegardes", "lire");
    if (!can(admin.role, "comptes", "supprimer")) throw new PermissionError();
    const { findOrphanMedia, deleteUnusedMedia } = await import("@/lib/media/store");
    const orphans = await findOrphanMedia();
    const removed = await deleteUnusedMedia(orphans.map((o) => o.key));
    await audit({ user: admin, action: "fichiers.nettoyer", entityType: "media", summary: `${removed} fichier(s) inutilisé(s) supprimé(s)` });
    return { ok: true, message: removed === 0 ? "Aucun fichier inutilisé." : `${removed} fichier(s) inutilisé(s) supprimé(s).` };
  } catch (error) {
    return failure(error);
  }
}
