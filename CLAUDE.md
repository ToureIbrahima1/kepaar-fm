# Identité officielle de la radio — référence obligatoire

Source de vérité : `logo-kepaar-fm.jpg` (racine du projet, 782 × 452 px, JPEG,
SHA-256 `4892647BE11DDB691C13F0AAE66207BA6C6E74BDD432C15395636CA8E375259C`).
Ce fichier ne doit jamais être modifié, compressé, remplacé, redessiné ni décliné.

## Nom officiel

**Kepaar FM** — K-e-p-a-a-r : un seul « p », deux « a ».

- C'est la graphie relevée sur le logo ; elle prévaut partout (titres, textes, balises `<title>`, métadonnées, alt, référencement).
- « Keppar » est une **faute** : ne jamais l'utiliser dans le contenu.
- Le dossier et le dépôt du projet s'appellent `kepaar-fm`, conformément à la graphie officielle ; l'ancien nom `keppar-fm` n'est plus utilisé. Ne pas les renommer sans accord.

## Fréquence

`99.7 FM` (point décimal, espace avant « FM »).

## Signature

`Informer et Eduquer` — exactement ainsi, « Eduquer » sans accent, comme sur le logo.

## Condition de livraison : autonomie complète de l'équipe

L'autonomie complète de l'équipe de Kepaar FM est un **critère obligatoire de livraison**,
pas une fonctionnalité facultative ou ultérieure. Le site n'est pas livrable tant que le
responsable de la radio ne peut pas gérer seul, sans intervention d'un développeur, au moyen
d'un espace d'administration sécurisé, simple et entièrement fonctionnel :

- les émissions ;
- les intervenants et leurs profils ;
- les associations entre intervenants et émissions, ainsi que leurs rôles ;
- les affiches et photographies ;
- les archives audio ;
- les contenus de la page d'accueil ;
- les informations de contact ;
- les paramètres et contenus de la rubrique de dons.

Pour chaque contenu, selon les droits attribués : créer, modifier, supprimer, enregistrer en
brouillon, prévisualiser, publier, dépublier.

Exigences obligatoires de l'espace d'administration :
- authentification sécurisée ;
- gestion des rôles et des permissions ;
- interface en français, adaptée aux téléphones et aux ordinateurs ;
- sauvegardes ;
- procédure de récupération de compte ;
- traçabilité des modifications (qui a changé quoi, et quand).

Conséquence pour le code : tout contenu saisi aujourd'hui dans le code (`src/config/site.ts`,
`src/content/`) devra être modifiable depuis l'administration avant la livraison.
Détail et état d'avancement : `docs/ARCHITECTURE.md`, section « Condition de livraison ».

## Présentation officielle (fournie par la radio)

Radio communautaire et islamique basée à **Ndorong, Kaolack, Sénégal**. Le texte de présentation officiel est dans
`src/content/presentation.ts` : le reproduire tel quel, sans le reformuler ni le compléter.
L'histoire de la radio n'a pas encore été communiquée (reste provisoire).

## Émissions et intervenants (contenus réels fournis par la radio)

Saisis dans `src/content/programmes.ts`. Les graphies des noms ci-dessous font foi,
même si les affiches présentent des variantes (ex. « Dr. Mouhammad Ahmad LO »).
Le rôle est propre à chaque émission.

| Émission | Rôle | Personne |
|---|---|---|
| Al Fatawa | Cheikh | Dr Ahmed Lô |
| Al Fatawa | Présentateur | Oustaze Abdallah Sall |
| Espaces féminins | Présentatrice | Sokhna Mariama Mergane |
| Ganou Yoor Yoor | Présentateur | Seydou Diallo |

- Ne pas ajouter les autres personnes visibles sur l'affiche Ganou Yoor Yoor.
- Aucune biographie, description, fréquence ni horaire de diffusion tant que la radio ne les a pas fournis
  (les dates visibles sur les affiches ne sont pas des horaires de diffusion).
- Affiches : originaux à la racine, copies strictement identiques dans `public/images/emissions/`.
  Ne jamais les modifier, compresser, recadrer ni redessiner ; affichées entières, jamais agrandies au-delà
  de leur taille réelle (seulement réduites si la place manque), et servies sans recompression.

| Original (racine) | Copie servie | SHA-256 |
|---|---|---|
| `al fatawa.jpg` (515 × 388) | `al-fatawa.jpg` | `59D4D52F37DAD36D0D18F753441AFB74D5351692149D10839F4AE57E5047AF93` |
| `espaces féminins.jpg` (206 × 206) | `espaces-feminins.jpg` | `FE41109F35EBF84033BF891E2EDF4CD2394F94E2B1B8FA658F33373CC25A2986` |
| `ganou yoor yoor.jpg` (206 × 206) | `ganou-yoor-yoor.jpg` | `9CAEA7B37621CACCCC00D154D76153E189C8FC1200815CC3E098385584857D11` |

## Couleurs (relevées sur le logo, médiane des pixels au cœur des tracés)

| Rôle | Code | Où dans le logo |
|---|---|---|
| Bleu profond | `#092268` | lettres « K e p a » (≈ `#0A1F59` sur « 99.7 FM ») |
| Vert | `#0C904A` | lettres « a r » et trait au-dessus de la signature |
| Rouge | `#C50A16` | ondes de l'antenne |
| Blanc | `#FFFFFF` | fond |
| Bleu cadre | `#1A6BBB` | cadre extérieur |
| Texte signature | `#121418` | « Informer et Eduquer » (quasi-noir) |

Valeurs extraites d'un JPEG compressé : fidèles à ± quelques unités. Une charte officielle avec des codes exacts primerait.

## Dans le code

- Le logo est servi depuis `public/images/logo-kepaar-fm.jpg`, copie strictement identique (même SHA-256) de l'original à la racine.
- Nom, fréquence, signature, ville et pays, logo : `src/config/site.ts` (ne pas les réécrire en dur ailleurs ; utiliser `site.name`, etc.).
- Coordonnées officielles (téléphone et WhatsApp, e-mail, Facebook, Telegram ; Ndorong, Kaolack) : valeur initiale dans `src/content/contact.ts`, puis gérées en base depuis `/admin/contenus/contact` ; lues via `publicQueries.getContact()`. Ne jamais mentionner l'association.
- Vocabulaire : « intervenants » partout (routes `/intervenants` ; `/participants` redirige). Émissions et intervenants : uniquement ceux fournis par la radio ; les trois émissions actuelles sont provisoires. Ne jamais inventer de données (ni histoire, ni date de fondation, ni biographie).
- Données : modèle dans `src/lib/domain/types.ts` ; deux versions par contenu (publiée / brouillon) en D1. Le site lit uniquement via `publicQueries` (`src/lib/data/queries.ts`, contenu publié) ; les aperçus via `previewQueries()`, avec les mêmes vues (`src/components/views/`). `src/content/` ne sert qu'au premier remplissage de la base.
- Administration (`/admin`, détail : `docs/ARCHITECTURE.md`) : chaque page et action serveur vérifie session et droit (`requirePermission`) ; toute modification est inscrite au journal ; aucun mot de passe inventé ni affiché : premier administrateur et récupération par `scripts/admin.mjs` (lien à usage unique) ; aucun secret dans le code ni dans Git ; ne jamais annoncer des sauvegardes actives tant qu'elles ne sont pas configurées et testées.
- Wrangler : toujours lancer avec `WRANGLER_SEND_METRICS=false` ; aucun déploiement, aucune commande `--remote`/`--distant` sans accord.
- Sécurité de `/admin` : ne jamais compter sur `src/proxy.ts` ni sur un `layout` ; toute nouvelle page, route ou action serveur vérifie elle-même session et droit (`tests/unit/admin-guards.test.ts` le contrôle).
- Fichiers téléversés : `/media/…` ne sert que les fichiers publiés et visibles ; l'administration et les aperçus utilisent `/admin/media/…` (`toAdminMediaSrc`, `withAdminMedia`). Dans D1, utiliser `instr()` et non `LIKE` pour chercher une clé (motifs LIKE limités à 50 caractères).
- Sauvegardes : `docs/SAUVEGARDES.md` ; jamais de clé privée, phrase secrète ni clé B2 dans le projet.
- Développement local : `docs/DEMARRAGE.md` ; services, mise en ligne prévue, maintenance et diagnostic (propriétaire et radio) : `docs/EXPLOITATION.md`. Dépôt GitHub privé (`origin`, branche `main`) : ne jamais changer sa visibilité ni utiliser `push --force`.
- Collaboration (README, « Collaboration et contributions ») : une branche par travail (`feature/…`, `fix/…`, `docs/…`), proposée par Pull Request ; jamais d'envoi direct sur `main`, que seul le propriétaire du dépôt fusionne.
- Comptes techniques (Yahoo `kepaarfm@yahoo.com`, Cloudflare) : documentation générale des comptes, des accès et des procédures de sécurisation et de transfert à la radio dans `docs/COMPTES-ET-ACCES.md`. Aucun secret ni état réel de sécurité des comptes dans le dépôt.
- Archives audio et lecteur (détail : `docs/ARCHITECTURE.md`, « Archives audio et lecteur ») :
  - aucun faux enregistrement, aucune fausse date, durée ou lecture ; une durée n'est affichée que si elle est lue dans le vrai fichier ;
  - aucun fichier audio de démonstration publié sur le site (tests : fichier temporaire hors du projet, supprimé ensuite) ;
  - le lecteur est persistant (`PlayerProvider` dans `src/app/(site)/layout.tsx`) : ne pas le déplacer dans une page, sinon la lecture s'arrête à la navigation ; sa barre ne doit masquer ni contenu ni navigation (espace réservé, z-30 sous le menu mobile) ;
  - tant qu'aucun enregistrement n'est publié : message honnête « aucun enregistrement » seulement ;
  - pas de catégories inventées : le filtre par thème n'apparaît que si des thèmes réels existent ;
  - la prévisualisation des brouillons reste réservée aux personnes connectées autorisées (`/admin/apercu`, `noindex`), jamais publique.
- Rubrique « Soutenir » (détail : `docs/ARCHITECTURE.md`) :
  - texte officiel « Merci de soutenir la radio Kepaar FM. Vos dons au 77 075 83 83 / 78 862 63 39 » ; chaque numéro accepte Wave et Orange Money (sans logo) ; marche à suivre pour un transfert manuel ;
  - aucun paiement intégré ou automatisé, aucune transaction ni confirmation simulée ; aucun nom, numéro, montant de donateur ni total affiché ou collecté ;
  - géré depuis `/admin/contenus/soutien`, lu via `publicQueries.getSupport()`.
- Rubrique « Contact » : coordonnées officielles avec liens directs ; **aucun formulaire** (rien qui ait l'air d'envoyer sans envoyer) ; aucune mention légale inventée.
- Aucun texte provisoire ni de démonstration sur le site public ; aucune annonce de diffusion en direct.
- Rouge = accent uniquement (bouton de soutien). Pas de `scroll-behavior: smooth` : il perturbe le défilement de Next.js à la navigation.
- Couleurs : classes Tailwind `brand-blue`, `brand-green`, `brand-red`, `brand-frame`, `brand-ink`, `brand-white` (définies dans `src/app/globals.css`).

## Next.js

@AGENTS.md
