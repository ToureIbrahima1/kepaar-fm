# Architecture — site public et espace d'administration

## Condition de livraison : autonomie de l'équipe

L'autonomie complète de l'équipe de Kepaar FM est un **critère obligatoire de livraison**
(même exigence que dans `CLAUDE.md`). Le responsable de la radio gère seul, depuis
`/admin`, sans intervention d'un développeur : émissions, intervenants et leurs profils,
associations et rôles, affiches et photos, archives audio, textes de la page d'accueil et des
rubriques, coordonnées, rubrique « Soutenir ». Pour chaque contenu, selon le rôle : créer,
modifier, supprimer, enregistrer en brouillon, prévisualiser, publier, dépublier.

### État des lieux (décembre 2026, développement local)

| Exigence | État |
|---|---|
| Émissions, intervenants, rôles, affiches et photos, archives audio | **Fait** — `/admin/emissions`, `/admin/intervenants`, `/admin/archives` |
| Textes de la page d'accueil et des rubriques | **Fait** — `/admin/contenus/textes` |
| Coordonnées (téléphone, WhatsApp, e-mail, Facebook, Telegram, adresse) | **Fait** — `/admin/contenus/contact` |
| Rubrique « Soutenir » (message, numéros, opérateurs, marche à suivre) | **Fait** — `/admin/contenus/soutien` |
| Brouillon / publication / dépublication / abandon / suppression | **Fait** (deux versions par contenu, voir plus bas) |
| Prévisualisation des brouillons | **Fait** — `/admin/apercu/…`, réservée aux personnes connectées, `noindex` |
| Authentification, rôles et permissions | **Fait** — vérification côté serveur à chaque page et action |
| Récupération de compte | **Fait** — lien à usage unique créé par un administrateur, ou en ligne de commande |
| Traçabilité | **Fait** — `/admin/journal` (modifications, connexions, échecs, refus) |
| Interface en français, téléphone et ordinateur | **Fait** (vérifié dans le navigateur ; à revérifier sur de vrais appareils) |
| Sauvegardes | **Non actives** : service prêt et testé en local (`services/sauvegarde/`), à mettre en service avec les vrais comptes — voir `docs/SAUVEGARDES.md` |

La livraison reste conditionnée au déploiement, à l'activation et au test des sauvegardes, et
à la vérification sur de vrais appareils. Elle l'est aussi au **transfert des comptes
techniques** (Yahoo, Cloudflare) à la radio : sécurisation, moyens de récupération au nom de
la radio et révocation des accès des intervenants extérieurs. Documentation générale des
comptes, des accès et des procédures de transfert : `docs/COMPTES-ET-ACCES.md`.

## Hébergement prévu : Cloudflare (non déployé)

Le compte Cloudflare de la radio existe ; au 4 décembre 2026, aucune ressource n'y était créée.
Son Account ID, le rôle de chaque service et les services à activer (Workers Paid, R2, domaine)
sont décrits dans `docs/COMPTES-ET-ACCES.md` (documentation générale ; l'état réel des comptes
est suivi par la radio, hors de Git).

- **Next.js 16.4.6** (bloqué : 16.5 est incompatible avec `@opennextjs/cloudflare` 1.20.19),
  construit pour Cloudflare Workers par OpenNext (`npm run cf:build`, `open-next.config.ts`).
- **D1** (`DB`) : contenus, comptes, sessions, journal. Schéma : `migrations/0001_schema.sql`.
- **R2** (`MEDIA`) : affiches, photos et fichiers audio téléversés ; (`NEXT_INC_CACHE_R2_BUCKET`) cache de Next.js.
- **D1** (`NEXT_TAG_CACHE_D1`) : étiquettes de cache d'OpenNext.
- `wrangler.jsonc` contient des identifiants **fictifs** (`00000000-…`) à remplacer à la création
  des ressources. Aucun secret n'est nécessaire au fonctionnement de l'administration.
- Le mot de passe est dérivé par PBKDF2 (100 000 itérations), ce qui demande le temps de calcul
  du **forfait Workers payant** (environ 5 USD par mois).
- En développement, `next dev` fournit D1 et R2 en local (`.wrangler/`, ignoré par Git) grâce à
  `initOpenNextCloudflareForDev()` (`next.config.ts`).

## Données : deux versions par contenu

Table `entries` (émissions, intervenants, enregistrements) et `settings` (textes, contact,
soutien) : chaque ligne garde `published` (ce que voit le public) et `draft` (modifications en
préparation), en JSON.

| Action | Effet |
|---|---|
| Enregistrer le brouillon | `draft` ← saisie ; le public ne voit aucun changement |
| Publier | `published` ← saisie (ou brouillon), `draft` vidé ; cache public invalidé |
| Retirer du site | `draft` ← version de travail, `published` vidé |
| Abandonner les modifications | `draft` vidé (seulement s'il existe une version publiée) |
| Supprimer | ligne supprimée ; fichiers qui ne servent plus supprimés de R2 |

- Premier démarrage : `ensureSeeded()` (`src/lib/data/seed.ts`) insère les contenus initiaux de
  `src/content/` comme publiés, une seule fois (marqueur `meta.contenu_initial`). Ensuite la base fait
  foi : `src/content/` ne sert plus que de valeur initiale.
- Lecture publique : `publicQueries` (`src/lib/data/queries.ts`) sur `publishedSource`
  (`unstable_cache`, étiquette `contenu`, invalidée par `updateTag` à chaque publication).
- Aperçu : `previewQueries()` sur `previewSource()` (brouillon sinon publié, sans cache). Les
  **mêmes composants de vue** (`src/components/views/`) servent au site et aux aperçus.
- `force-dynamic` sur les mises en page : aucune page n'est figée au moment de la construction.
- Le slug est fixé à la création (`uniqueSlug`) ; les relations passent par `id`.
- Supprimer une émission est refusé tant que des enregistrements y sont rattachés. Supprimer un
  intervenant le retire des émissions et des enregistrements (versions publiée et brouillon).
- Un enregistrement n'est visible que si lui **et** son émission sont publiés ; un lien vers un
  intervenant non publié est ignoré.

## Administration (`src/app/admin/`)

```
src/app/admin/layout.tsx              noindex, sans cache (en-têtes aussi dans next.config.ts)
src/app/admin/login/                  connexion
src/app/admin/reinitialisation/[jeton] choix du mot de passe (invitation ou réinitialisation)
src/app/admin/(espace)/               pages protégées : tableau de bord, émissions, intervenants,
                                      archives, contenus (textes, contact, soutien), comptes,
                                      journal, sauvegardes, mon compte
src/app/admin/apercu/[[...chemin]]    aperçu du site avec les brouillons
src/app/admin/api/televersement/      envoi des images et de l'audio
src/app/admin/actions.ts              toutes les actions serveur (droits, validation, journal)
src/app/admin/media/[...key]/         fichiers R2 pour l'administration et les aperçus (brouillons compris, droits vérifiés)
src/app/media/[...key]/               fichiers R2 PUBLIÉS seulement (requêtes partielles pour l'audio)
src/lib/admin/                        auth, permissions, mots de passe, comptes, journal, formulaires
src/lib/media/                        reconnaissance des fichiers, stockage et nettoyage
src/components/admin/                 interface de l'administration
scripts/admin.mjs                     premier administrateur et récupération en ligne de commande
```

### Sécurité

- Session : jeton aléatoire de 32 octets, cookie `kfm_session` HttpOnly, Secure, SameSite=Strict,
  limité à `/admin`, 8 heures ; seule l'empreinte SHA-256 est en base. Déconnexion = suppression.
- Mots de passe : PBKDF2-SHA256, sel aléatoire, 100 000 itérations ; 12 caractères minimum.
  Personne ne choisit le mot de passe d'un autre : un administrateur crée le compte **sans mot de
  passe** et transmet un lien d'invitation à usage unique (7 jours).
- Connexion : message d'erreur unique ; blocage 15 minutes après 5 échecs par adresse e-mail ou
  20 par adresse IP ; temps de réponse identique que l'adresse existe ou non.
- **Aucune sécurité ne dépend de `src/proxy.ts`** (pris en charge à titre expérimental par OpenNext
  sur Cloudflare) : il ne traite plus `/admin`. **Chaque page, action serveur et route** vérifie
  la session et le droit en base (`requireUser`, `userWith`, `requirePermission`, `currentUser`) ;
  ne pas se fier à une mise en page (`layout`) pour protéger une page. Contrôlé par
  `tests/unit/admin-guards.test.ts` (toute nouvelle page ou action sans garde fait échouer les tests).
- Journal : refus (pages, actions, fichiers, envois), échecs de connexion et erreurs imprévues
  des actions (`erreur`, sans détail technique) sont inscrits avec le compte concerné.
- Changer de mot de passe ferme toutes les sessions ; changer le rôle ou désactiver un compte
  ferme ses sessions ; il reste toujours au moins un administrateur actif.
- Téléversement : type reconnu sur les premiers octets (pas sur le nom), taille limitée (images
  10 Mo, audio 500 Mo), en-tête `Origin` vérifié, fichier stocké tel quel sous une clé aléatoire.
- Fichiers téléversés — deux adresses, vérifiées côté serveur à chaque requête :
  - `/media/<clé>` (public) : servi **seulement** si le fichier figure dans un contenu publié ET
    visible (liste calculée depuis les requêtes publiques, invalidée à chaque publication) ; sinon
    404, même pour une personne connectée. Cache navigateur limité à 5 minutes.
  - `/admin/media/<clé>` (administration, aperçus) : session obligatoire (401), puis droit `lire`
    sur un contenu qui utilise le fichier ; un fichier encore inutilisé n'est visible que par la
    personne qui l'a envoyé et les administrateurs ; refus = 404 journalisé ; `private, no-store`, `noindex`.
  - Les contenus enregistrent toujours `/media/…` ; l'administration et les aperçus affichent
    `/admin/media/…` (`src/lib/media/paths.ts`). L'aperçu ne montre les brouillons que des
    domaines que la personne peut lire (les autres : version publiée).
  - Requêtes D1 : `instr()` plutôt que `LIKE` (D1 limite les motifs LIKE à 50 caractères).

### Rôles (`src/lib/admin/permissions.ts`)

| Rôle | Droits |
|---|---|
| Administrateur | tout, dont comptes, journal, sauvegardes, nettoyage des fichiers |
| Éditeur | émissions, intervenants, archives, textes : brouillon, publication, suppression ; journal en lecture |
| Contributeur | émissions, intervenants, archives, textes : brouillons seulement |
| Responsable du soutien | rubrique « Soutenir » : brouillon et publication |
| Responsable des contacts | coordonnées : brouillon et publication |

### Premier administrateur et récupération de compte

```
npm run admin:creer -- --email adresse@exemple --nom "Prénom Nom"            # base locale
npm run admin:creer -- --email adresse@exemple --nom "Prénom Nom" --distant  # base en ligne
npm run admin:lien  -- --email adresse@exemple [--distant]                   # lien de réinitialisation
```

Le script affiche un lien à usage unique ; aucun mot de passe n'est créé ni affiché. Ensuite,
tout se fait dans `/admin/comptes` (création, rôle, désactivation, nouveau lien). Il n'y a pas
d'envoi d'e-mail : le lien est transmis par un moyen sûr, en personne ou par message privé.

## Archives audio et lecteur

- Envoi audio en morceaux de 10 Mo (multipart R2), barre de progression, 3 nouvelles tentatives
  par morceau, annulation ; la durée est lue dans le fichier par le navigateur (jamais estimée).
- `/media/…` répond aux requêtes partielles (`Range`, 4 Mo au plus par réponse) pour l'avance rapide.
- Lecteur **persistant** : `PlayerProvider` dans `src/app/(site)/layout.tsx` ; la lecture continue
  pendant la navigation. Sans enregistrement publié, la page Archives l'indique simplement.
- Le filtre par thème n'apparaît que si des thèmes existent. Aucun fichier de démonstration publié.

## Rubriques « Soutenir » et « Contact »

- Soutenir : texte officiel, numéros 77 075 83 83 et 78 862 63 39 (Wave et Orange Money), marche à
  suivre pour un transfert manuel. **Le site ne traite aucun paiement** et n'enregistre aucun don,
  nom, numéro ou montant de donateur ; aucun total affiché.
- Contact : coordonnées officielles avec liens directs (`tel:`, `https://wa.me/221…`, `mailto:`,
  Facebook, Telegram). **Aucun formulaire** : le site ne reçoit ni ne stocke aucun message.

## Sauvegardes (non actives)

Dispositif complet, procédure de mise en service et de restauration : **`docs/SAUVEGARDES.md`**.
Tant que le service n'est pas déployé **et testé par une restauration**, `/admin/sauvegardes`
affiche « Sauvegardes non configurées ».

## Tests

- `npm test` : tests unitaires (droits, gardes de toutes les routes, mots de passe, formulaires,
  fichiers, signature S3, chaîne de sauvegarde et restauration avec données fictives).
- `npm run test:integration -- --site http://localhost:8787` (après `npm run cf:build` puis
  `npm run cf:preview`) : tests de sécurité HTTP dans le moteur Workers local — accès anonymes,
  sans permission et autorisés, appels directs des actions serveur, fichiers publiés et brouillons,
  journal. Comptes et sessions fictifs temporaires (sans mot de passe), tout est supprimé à la fin.
  Refuse toute adresse autre que localhost.

## Anomalie connue (outil de test, pas le site)

Le script de vérification des codes HTTP (hors dépôt) envoie aussi, pour chaque page
existante, une requête de navigation interne réduite à l'en-tête `RSC: 1`. Next.js
répond alors `307` (redirection vers `?_rsc`), ce qui donne un écart par page existante.
Le site n'est pas en cause : les vraies navigations du navigateur renvoient `200`.
