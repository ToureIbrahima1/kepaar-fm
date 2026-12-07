# Kepaar FM — site officiel

Site de **Kepaar FM**, 99.7 FM — « Informer et Eduquer », radio communautaire et islamique de
Ndorong, Kaolack (Sénégal), avec son **espace d'administration** : l'équipe de la radio gère
elle-même les émissions, les intervenants, les affiches et photos, les archives audio, les textes,
les coordonnées et la rubrique de soutien, sans intervention d'un développeur.

> **État : fonctionnel en local, site non mis en ligne.** Aucune ressource Cloudflare n'est
> créée et les sauvegardes ne sont pas actives (voir « Services »). La livraison reste
> conditionnée à la mise en ligne, aux sauvegardes testées, à la vérification sur de vrais
> appareils et au transfert des comptes ([`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)).

L'identité de la radio (nom, fréquence, signature, couleurs, logo) et les règles du projet sont
définies dans [`CLAUDE.md`](CLAUDE.md) : c'est la référence à respecter avant toute modification.

## Documentation

| Document | Contenu |
|---|---|
| [`docs/DEMARRAGE.md`](docs/DEMARRAGE.md) | développement local : installer, lancer, données locales, tests, erreurs fréquentes |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | site public, administration, rôles, données, fichiers, lecteur, routes et sécurité |
| [`docs/EXPLOITATION.md`](docs/EXPLOITATION.md) | pour le propriétaire et la radio : état des services, mise en ligne prévue, migrations, surveillance, maintenance, diagnostic |
| [`docs/SAUVEGARDES.md`](docs/SAUVEGARDES.md) | sauvegardes chiffrées (non actives), mise en service, restauration |
| [`docs/COMPTES-ET-ACCES.md`](docs/COMPTES-ET-ACCES.md) | comptes techniques, droits à attribuer, sécurisation et transfert à la radio |
| [`CLAUDE.md`](CLAUDE.md) | identité officielle, contenus fournis par la radio, règles et interdits |

## Technologies

| Domaine | Outils |
|---|---|
| Application | **Next.js 16.4.6** (App Router), **React 19.3**, TypeScript, Tailwind CSS 4 |
| Hébergement prévu | **Cloudflare Workers**, via **OpenNext** (`@opennextjs/cloudflare` 1.20.19) et **Wrangler** 4.171 |
| Données | **Cloudflare D1** (SQLite) ; fichiers dans **Cloudflare R2** |
| Sauvegardes (prévues) | Worker séparé vers **Backblaze B2** (API S3), exports chiffrés RSA-OAEP + AES-256-GCM |
| Qualité | ESLint, `tsc`, tests unitaires `node --test`, tests de sécurité HTTP dans le moteur Workers local |
| Environnement | Node.js **26.14 ou plus** (`.nvmrc`) |

## Architecture générale

```
Navigateur ──► Worker Cloudflare (Next.js construit par OpenNext)
                 ├─ site public  src/app/(site)/   lit le contenu PUBLIÉ (publicQueries)
                 ├─ administration src/app/admin/  session + droit vérifiés à chaque page et action
                 ├─ /media/…   fichiers publiés seulement ; /admin/media/… pour l'administration
                 ├─ D1 « DB »  contenus (version publiée + brouillon), comptes, sessions, journal
                 └─ R2 « MEDIA » affiches, photos et audio téléversés
Worker de sauvegarde (services/sauvegarde/) ──► Backblaze B2   [non déployé]
```

En local, D1 et R2 sont simulés dans `.wrangler/` (ignoré par Git) : aucun compte n'est
nécessaire pour développer.

## Démarrage rapide

Prérequis : Node.js 26.14 ou plus, Git, accès au dépôt privé (voir « Collaboration et
contributions »). Détail et erreurs fréquentes : [`docs/DEMARRAGE.md`](docs/DEMARRAGE.md).

```bash
git clone https://github.com/ToureIbrahima1/kepaar-fm.git
cd kepaar-fm
npm ci                        # installe exactement les versions de package-lock.json
npm run db:migrate:local      # crée la base locale (.wrangler/) et applique migrations/
npm run admin:creer -- --email adresse@exemple.test --nom "Prénom Nom"   # lien d'invitation
npm run dev                   # http://localhost:3000 — administration : /admin
```

Aucune variable d'environnement n'est nécessaire en local ; `.dev.vars.example` est un modèle
sans secret réservé au futur service de sauvegarde. Wrangler s'utilise avec
`WRANGLER_SEND_METRICS=false`. Au premier affichage, la base locale reçoit les contenus officiels
de `src/content/`. Le lien d'invitation permet de choisir le mot de passe du premier
administrateur : aucun mot de passe n'est créé ni affiché par le script.

## Tests et construction

```bash
npm run typecheck    # génère les types de Next.js (next typegen), puis contrôle TypeScript
npm run lint
npm test             # 38 tests unitaires (droits, gardes, mots de passe, formulaires, fichiers, sauvegardes)
npm run build        # construction Next.js
npm run cf:build     # construction pour Cloudflare Workers (OpenNext)
npm run cf:preview   # aperçu local dans le moteur Workers, http://localhost:8787 (aucun déploiement)
npm run test:integration -- --site http://localhost:8787   # 78 contrôles de sécurité HTTP, aperçu en marche
```

`npm run cf:typegen` régénère `worker-configuration.d.ts` (types des liaisons Cloudflare) après
une modification de `wrangler.jsonc`. Aucune de ces commandes ne touche aux services en ligne.

## Collaboration et contributions

Le dépôt est **privé** et appartient à son propriétaire, qui garde le contrôle de la branche
`main` et décide seul des fusions. Les développeurs collaborateurs proposent leurs modifications ;
ils ne déploient rien et n'ont accès à aucun compte d'exploitation (Cloudflare, Backblaze, Yahoo).

**1. Accès.** Le propriétaire invite chaque développeur sur GitHub (**Settings → Collaborators**).
Le développeur accepte l'invitation avec **son propre** compte GitHub, de préférence protégé par
la validation en deux étapes, puis clone le dépôt et l'installe (« Démarrage rapide » ci-dessus).

**2. Une branche par travail**, créée à partir d'un `main` à jour :

```bash
git switch main
git pull
git switch -c feature/nom-fonctionnalite     # ou fix/nom-correction, docs/nom-document
```

Noms en minuscules, mots séparés par des tirets : `feature/…` (fonctionnalité), `fix/…`
(correction), `docs/…` (documentation).

**3. Envoyer ses modifications.** Avant chaque envoi, lancer au minimum `npm run typecheck`,
`npm run lint`, `npm test` et `npm run build` ; si l'administration, les fichiers ou la sécurité
sont touchés, aussi `cf:build`, `cf:preview` et `test:integration` (78/78 attendu). Puis :

```bash
git push -u origin feature/nom-fonctionnalite
```

**4. Ouvrir une Pull Request** sur GitHub (bouton **Compare & pull request**), avec `main` comme
branche de destination. Décrire ce qui change, pourquoi, et les tests lancés avec leur résultat.

**5. Attendre la validation.** Le propriétaire examine la Pull Request. Les corrections demandées
se font sur la **même branche** (nouveaux commits, nouvel envoi) : la Pull Request se met à jour.
Seul le propriétaire fusionne dans `main`. Après la fusion, la branche peut être supprimée et
chacun met à jour son `main` local (`git switch main && git pull`).

**Règles.**
- Jamais d'envoi direct sur `main`, jamais de `git push --force` sur `main`, jamais de réécriture
  de l'historique partagé. Tant que la protection de `main` n'est pas activée sur GitHub, ces
  règles reposent sur la discipline de chacun : GitHub ne les impose pas.
- Respecter [`CLAUDE.md`](CLAUDE.md) : identité de la radio, contenus officiels, logo et affiches
  jamais modifiés, aucune donnée inventée.
- Aucun secret, mot de passe, jeton ni fichier `.env`/`.dev.vars` dans un commit.
- Aucune commande Cloudflare `--remote`, aucun déploiement, aucune création de service.

## Services

| Service | Rôle | État |
|---|---|---|
| **GitHub** (dépôt privé) | code source, documentation et historique ; **aucun** secret, aucune base, aucun fichier téléversé | **en place** (branche `main`) |
| **Cloudflare Workers** | hébergement du site et de l'administration | **non déployé** |
| **Cloudflare D1** | base de données : contenus, comptes, sessions, journal | **non créée** en ligne ; base locale en développement |
| **Cloudflare R2** | affiches, photos et audio téléversés, cache de Next.js | **non activé** en ligne ; stockage local en développement |
| **Backblaze B2** | sauvegardes chiffrées hors de Cloudflare | **aucun compte** ; sauvegardes **non actives** |
| Nom de domaine | adresse publique | **non acheté** |

Détail et procédure de mise en ligne prévue : [`docs/EXPLOITATION.md`](docs/EXPLOITATION.md).

## Organisation

```
logo-kepaar-fm.jpg, *.jpg     logo et affiches officiels originaux (ne jamais modifier)
public/images/                copies identiques du logo et des affiches
migrations/                   schéma de la base D1
src/app/(site)/               pages publiques : /, /emissions, /intervenants, /archives,
                              /a-propos, /contact, /soutenir
src/app/admin/                espace d'administration (protégé)
src/app/media/                fichiers téléversés publiés (R2)
src/components/views/         vues partagées par le site et les aperçus
src/config/site.ts            identité : nom, fréquence, signature, logo, ville
src/content/                  contenus initiaux (insérés une seule fois dans la base)
src/lib/data/                 base de données, lectures publiques et aperçus
src/lib/admin/                authentification, rôles, journal, validation des formulaires
src/lib/media/                reconnaissance, stockage, accès et nettoyage des fichiers
scripts/admin.mjs             premier administrateur et récupération de compte
scripts/sauvegarde/           outils hors ligne : clés, déchiffrement, restauration
services/sauvegarde/          service de sauvegarde D1/R2 → B2 (Worker séparé, non déployé)
tests/unit/                   tests unitaires
tests/integration/            tests de sécurité HTTP (serveur local)
```

Aucune donnée inventée : un champ vide n'apparaît pas sur le site.
