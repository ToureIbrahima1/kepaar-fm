/**
 * Rubrique « Soutenir » : dons par transfert manuel Wave ou Orange Money.
 *
 * Le site ne traite AUCUN paiement : il affiche les numéros officiels de la radio et
 * explique comment envoyer un don depuis l'application de l'opérateur. Aucune
 * transaction n'est simulée ; aucune donnée de donateur (nom, numéro, montant, liste,
 * total) n'existe dans ce modèle, donc rien de tel ne peut être affiché.
 *
 * Modifiable depuis l'administration (permission `soutien.gerer`).
 * Module sans dépendance (testé par `tests/unit/`).
 */

export type DonationNumber = {
  /** Numéro tel qu'il est affiché (ex. « 77 075 83 83 »). */
  number: string;
  /** Opérateurs acceptés sur ce numéro. */
  wave: boolean;
  orangeMoney: boolean;
};

export type SupportSettings = {
  /** Texte officiel de soutien (ex. « Merci de soutenir la radio Kepaar FM. Vos dons au … »). */
  message: string;
  /** Phrase d'introduction de la page (ex. nature de la radio). */
  introduction: string;
  numbers: DonationNumber[];
  /** Étapes du transfert manuel, dans l'ordre. */
  instructions: string[];
  /** Engagement de confidentialité affiché au public. */
  privacy: string;
};

/** Numéros réellement utilisables : non vides, au moins un opérateur. */
export function usableNumbers(settings: SupportSettings): DonationNumber[] {
  return settings.numbers
    .map((n) => ({ ...n, number: n.number.trim() }))
    .filter((n) => /\d/.test(n.number) && (n.wave || n.orangeMoney));
}

/** « Wave et Orange Money », « Wave », « Orange Money ». */
export function operatorsLabel(n: Pick<DonationNumber, "wave" | "orangeMoney">): string {
  return [n.wave && "Wave", n.orangeMoney && "Orange Money"].filter(Boolean).join(" et ");
}
