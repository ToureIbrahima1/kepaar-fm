import type { Queries } from "./queries";

/**
 * Données de chaque page, chargées par la même fonction pour le site public
 * (requêtes publiées) et pour les aperçus de l'administration (requêtes d'aperçu) :
 * un aperçu montre donc exactement ce que verra le public après publication.
 */

export async function loadHomeData(q: Queries) {
  const [texts, emissions, latest, contact, support] = await Promise.all([
    q.getTexts(),
    q.getPublishedEmissions(),
    q.getLatestArchiveItems(3),
    q.getContact(),
    q.getSupport(),
  ]);
  return { texts, emissions, latest, contact, support };
}
export type HomeData = Awaited<ReturnType<typeof loadHomeData>>;

export async function loadAboutData(q: Queries) {
  const [texts, contact] = await Promise.all([q.getTexts(), q.getContact()]);
  return { texts, address: contact.address };
}
export type AboutData = Awaited<ReturnType<typeof loadAboutData>>;

export async function loadContactData(q: Queries) {
  return { contact: await q.getContact() };
}
export type ContactData = Awaited<ReturnType<typeof loadContactData>>;

export async function loadSupportData(q: Queries) {
  const [support, contact] = await Promise.all([q.getSupport(), q.getContact()]);
  return { support, hasContact: Boolean(contact.phone || contact.email || contact.whatsapp) };
}
export type SupportData = Awaited<ReturnType<typeof loadSupportData>>;
