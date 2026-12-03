# Architecture — préparation de l'espace administrateur

Le site public est prêt à recevoir un espace administrateur sécurisé, **non encore développé**.
Ce document décrit ce qui est en place et ce qu'il restera à brancher.

## Besoins couverts par le modèle

| Besoin de l'équipe | Prévu dans le modèle (`src/lib/domain/types.ts`) |
|---|---|
| Ajouter, modifier, publier, dépublier des émissions | `Emission` avec `status: "draft" \| "published"` |
| Photo de couverture propre à chaque émission | `Emission.cover?: ImageAsset` (visuel neutre si absente) |
| Profils des Cheikhs et autres participants | `Participant` : `title?` (ex. « Cheikh »), `name`, `photo?`, `bio?` (facultative), `role?` |
| Plusieurs participants par émission, plusieurs émissions par participant | `Emission.participantIds` (relation plusieurs-à-plusieurs) |
| Enregistrements : titre, date, émission, participants | `Recording` : `title`, `broadcastDate`, `emissionId`, `participantIds`, `audio` |

## Couches

```
src/lib/domain/types.ts        modèle de données commun (site public + future administration)
src/lib/domain/slug.ts         adresses (slugs) : génération unique, format accepté
src/proxy.ts                   vrai code 404 pour une émission ou un participant inconnu, avant rendu
src/lib/data/source.ts         source brute : SEUL point à remplacer (aujourd'hui vide)
src/lib/data/queries.ts        lectures du site public — ne renvoient que le contenu publié
src/lib/data/admin-contract.ts liste typée des opérations d'administration (non implémentée)
src/components/…               affichage uniquement, ne connaît pas la source des données
src/app/(site)/                pages publiques, avec en-tête et pied de page du site
src/app/admin/                 (à créer) espace administrateur, avec sa propre mise en page
```

Règles :
- Les pages publiques lisent **uniquement** via `queries.ts`. Un brouillon n'apparaît jamais sur le site.
- Un enregistrement n'est visible que si lui **et** son émission sont publiés.
- Aucune donnée fictive dans `source.ts` : les contenus réels viendront de l'administration.
- Les relations passent toujours par `id`, jamais par le nom ; le `slug` est fixé à la création et unique (homonymes : `nom`, `nom-2`…).
- Un identifiant ou une adresse en double bloque l'affichage (erreur explicite) ; un lien vers un contenu absent ou dépublié est ignoré.
- Avec Cache Components, `notFound()` dans une page arrive trop tard pour changer le code HTTP : l'existence des adresses `/emissions/…` et `/participants/…` est vérifiée dans `src/proxy.ts`. Avec une base de données, `isPublished…Slug` deviendra une requête ciblée sur le slug.

## Intégration future (étape Supabase)

1. **Base de données** — tables proposées :
   `emissions`, `participants`, `emission_participants` (liaison), `recordings`,
   `recording_participants` (liaison). Les colonnes reprennent les types du modèle.
2. **Source** — écrire une implémentation de `ContentSource` qui lit ces tables et
   remplacer `contentSource` dans `source.ts`. Aucune page ni composant à modifier.
3. **Fichiers** — couvertures et photos dans un stockage d'images, audio dans un stockage
   dédié (Cloudflare R2 prévu). Déclarer leurs domaines dans `images.remotePatterns`
   de `next.config.ts` pour l'optimisation des images.
4. **Administration** — créer `src/app/admin/` (route séparée, sa propre mise en page,
   protégée par authentification), qui implémente `AdminContentService` :
   formulaires d'émission, de participant, d'enregistrement, sélection multiple des
   participants, boutons Publier / Dépublier, téléversement des fichiers.
5. **Mise à jour du site** — après chaque modification dans l'administration,
   invalider le cache des pages concernées pour que le site public se mette à jour
   sans redéploiement.

## Anomalie connue (outil de test, pas le site)

Le script de vérification des codes HTTP (hors dépôt) envoie aussi, pour chaque page
existante, une requête de navigation interne réduite à l'en-tête `RSC: 1`. Next.js
répond alors `307` (redirection vers `?_rsc`), ce qui donne **7 écarts** affichés par
le script. Cause confirmée : Next.js exige un paramètre `_rsc` calculé à partir des
en-têtes du navigateur et redirige toute requête qui ne le fournit pas. Le site n'est
pas en cause : la redirection touche aussi `/`, `/a-propos` et `/contact`, que
`src/proxy.ts` ne traite pas, et les vraies navigations du navigateur renvoient `200`
(vérifié sur le serveur de production). Les codes des pages elles-mêmes (200 / 404)
sont conformes.
