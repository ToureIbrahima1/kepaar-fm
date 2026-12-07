/**
 * Rubrique « Contact » : coordonnées officielles de la radio, modifiables depuis
 * l'administration (permission `contact.gerer`).
 *
 * Aucun formulaire d'envoi n'existe sur le site : aucun système de réception des
 * messages n'est en service. Le public contacte la radio par téléphone, WhatsApp,
 * e-mail, Facebook ou Telegram.
 *
 * Module sans dépendance (testé par `tests/unit/`).
 */

export type ContactSettings = {
  /** Phrase d'introduction de la page Contact. */
  introduction: string;
  /** Adresse postale ou localisation (ex. « NDORONG, Kaolack, Sénégal »). */
  address: string | null;
  /** L'adresse n'est publiée que si la radio l'a choisi. */
  addressVisible: boolean;
  /** Téléphone public, au format affiché (ex. « +221 77 114 52 65 »). */
  phone: string | null;
  /** Numéro WhatsApp, au format affiché ; souvent le même que le téléphone. */
  whatsapp: string | null;
  email: string | null;
  facebookUrl: string | null;
  telegramUrl: string | null;
};

/** Chiffres seuls (« +221 77 114 52 65 » → « 221771145265 »). */
export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

/**
 * Numéro au format international sans « + » ni espace, indicatif du Sénégal ajouté si
 * le numéro saisi est local (9 chiffres, ex. « 77 114 52 65 »). `null` si invalide.
 */
export function internationalDigits(phone: string): string | null {
  let digits = phoneDigits(phone);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 9) digits = `221${digits}`;
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

/** Lien d'appel : « tel:+221771145265 ». */
export function telHref(phone: string): string | null {
  const digits = internationalDigits(phone);
  return digits ? `tel:+${digits}` : null;
}

/** Lien WhatsApp officiel (https://wa.me/<indicatif><numéro>, sans « + » ni espace). */
export function whatsappHref(phone: string): string | null {
  const digits = internationalDigits(phone);
  return digits ? `https://wa.me/${digits}` : null;
}

/** Adresse e-mail plausible (contrôle de forme seulement). */
export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) && value.trim().length <= 254;
}

/** Lien https vers l'un des domaines attendus (ex. facebook.com, t.me). */
export function isHttpsUrlOn(value: string, hosts: string[]): boolean {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return hosts.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export const FACEBOOK_HOSTS = ["facebook.com", "fb.com", "fb.me"];
export const TELEGRAM_HOSTS = ["t.me", "telegram.me"];

/** Coordonnées publiques : valeurs vides retirées, adresse seulement si publiée, liens vérifiés. */
export type PublicContact = {
  introduction: string;
  address: string | null;
  phone: { label: string; href: string } | null;
  whatsapp: { label: string; href: string } | null;
  email: { label: string; href: string } | null;
  facebook: { label: string; href: string } | null;
  telegram: { label: string; href: string } | null;
};

export function toPublicContact(settings: ContactSettings): PublicContact {
  const clean = (v: string | null) => v?.trim() || null;
  const phone = clean(settings.phone);
  const whatsapp = clean(settings.whatsapp);
  const email = clean(settings.email);
  const facebook = clean(settings.facebookUrl);
  const telegram = clean(settings.telegramUrl);
  const phoneHref = phone ? telHref(phone) : null;
  const waHref = whatsapp ? whatsappHref(whatsapp) : null;
  return {
    introduction: settings.introduction.trim(),
    address: settings.addressVisible ? clean(settings.address) : null,
    phone: phone && phoneHref ? { label: phone, href: phoneHref } : null,
    whatsapp: whatsapp && waHref ? { label: whatsapp, href: waHref } : null,
    email: email && isEmail(email) ? { label: email, href: `mailto:${email}` } : null,
    facebook: facebook && isHttpsUrlOn(facebook, FACEBOOK_HOSTS) ? { label: "Facebook", href: facebook } : null,
    telegram: telegram && isHttpsUrlOn(telegram, TELEGRAM_HOSTS) ? { label: "Telegram", href: telegram } : null,
  };
}

export function hasPublicContact(contact: PublicContact): boolean {
  return Boolean(
    contact.address || contact.phone || contact.whatsapp || contact.email || contact.facebook || contact.telegram,
  );
}
