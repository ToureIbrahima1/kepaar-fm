# Kepaar FM — site officiel

Socle technique du site de **Kepaar FM**, 99.7 FM — « Informer et Eduquer ».

L'identité de la radio (nom, fréquence, signature, couleurs, logo) est définie dans [`CLAUDE.md`](CLAUDE.md) : c'est la référence à respecter.

## Démarrer

```bash
npm install
npm run dev      # http://localhost:3000
```

Autres commandes : `npm run lint`, `npm run build`, `npm start`.

## Organisation

```
logo-kepaar-fm.jpg            logo officiel original (ne jamais modifier)
public/images/                ressources publiques (copie identique du logo)
src/app/(site)/                pages publiques : /, /emissions, /emissions/[slug],
                              /participants, /participants/[slug], /archives,
                              /a-propos, /contact, /soutenir
src/components/layout/        en-tête, menus ordinateur et mobile, pied de page
src/components/home/          sections de la page d'accueil
src/components/emissions/     carte et grille des émissions
src/components/participants/  carte et grille des participants
src/components/recordings/    liste des enregistrements
src/components/contact/       coordonnées (emplacements réservés tant qu'elles sont vides)
src/components/ui/            briques réutilisables (boutons, sections, images, états vides…)
src/components/brand/         logo officiel
src/config/site.ts            nom, fréquence, signature, logo, coordonnées — source unique
src/config/navigation.ts      menu principal et lien de soutien
src/lib/domain/types.ts       modèle de données (émissions, participants, enregistrements)
src/lib/data/                 accès aux données (source vide pour l'instant, lectures publiques)
src/content/placeholders.ts   textes provisoires
docs/ARCHITECTURE.md          préparation du futur espace administrateur
```

Aucune donnée fictive : tant qu'une liste est vide, la page affiche un état vide.
Les textes provisoires portent le badge « Texte provisoire » à l'écran.

Les couleurs officielles sont disponibles en classes Tailwind : `brand-blue`, `brand-green`, `brand-red`, `brand-frame`, `brand-ink`, `brand-white`.
