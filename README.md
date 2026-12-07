# Kepaar FM — site officiel

Site de **Kepaar FM**, 99.7 FM — « Informer et Eduquer », avec son espace d'administration.

L'identité de la radio (nom, fréquence, signature, couleurs, logo) est définie dans [`CLAUDE.md`](CLAUDE.md) : c'est la référence à respecter.
Architecture, sécurité et administration : [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Services utilisés

| Service | Rôle | État |
|---|---|---|
| **GitHub** (dépôt privé) | code source, documentation et historique des modifications ; **aucun** secret, aucune base, aucun fichier téléversé | dépôt créé, contenu à envoyer |
| **Cloudflare Workers** | hébergement du site et de l'administration (construits par OpenNext) | **non déployé** |
| **Cloudflare D1** | base de données : contenus, comptes, sessions, journal | **non créée** en ligne ; base locale en développement |
| **Cloudflare R2** | stockage des affiches, photos et fichiers audio téléversés, et cache de Next.js | **non activé** en ligne ; stockage local en développement |
| **Backblaze B2** | sauvegardes chiffrées hors de Cloudflare (base et fichiers) | **aucun compte** ; sauvegardes **non actives** |

En développement, D1 et R2 sont simulés sur le poste dans `.wrangler/` (ignoré par Git).
Mise en ligne prévue : [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) ; sauvegardes :
[`docs/SAUVEGARDES.md`](docs/SAUVEGARDES.md) ; comptes, accès et procédures de transfert à la radio :
[`docs/COMPTES-ET-ACCES.md`](docs/COMPTES-ET-ACCES.md).

## Reprendre le projet depuis un clone

Prérequis : **Node.js 26.14 ou plus** (version indiquée dans `.nvmrc`) et Git. Aucun compte
Cloudflare n'est nécessaire pour travailler en local. Wrangler s'utilise avec
`WRANGLER_SEND_METRICS=false` (ou une fois pour toutes : `npx wrangler telemetry disable`).

```bash
git clone <adresse du dépôt> kepaar-fm
cd kepaar-fm
npm ci                        # installe exactement les versions de package-lock.json
npm run db:migrate:local      # crée la base locale (.wrangler/) et applique migrations/
npm run admin:creer -- --email adresse@exemple --nom "Prénom Nom"   # affiche un lien d'invitation
npm run dev                   # http://localhost:3000 — administration : /admin
```

Au premier affichage, la base locale reçoit les contenus initiaux de `src/content/`. Le lien
d'invitation permet de choisir le mot de passe du premier administrateur (aucun mot de passe
n'est créé ni affiché par le script).

## Vérifications

À lancer dans cet ordre :

```bash
npm run typecheck    # génère les types de Next.js (next typegen), puis contrôle TypeScript
npm run lint
npm test             # tests unitaires (droits, gardes, mots de passe, formulaires, fichiers, sauvegardes)
npm run build        # construction Next.js
npm run cf:build     # construction pour Cloudflare Workers (OpenNext)
npm run cf:preview   # aperçu local dans le moteur Workers, http://localhost:8787 (aucun déploiement)
npm run test:integration -- --site http://localhost:8787   # tests de sécurité HTTP, aperçu en marche
```

`npm run cf:typegen` régénère `worker-configuration.d.ts` (types des liaisons Cloudflare) après
une modification de `wrangler.jsonc`. Aucune de ces commandes ne touche aux services en ligne.

## Organisation

```
logo-kepaar-fm.jpg            logo officiel original (ne jamais modifier)
public/images/                copies identiques du logo et des affiches
migrations/                   schéma de la base D1
src/app/(site)/               pages publiques : /, /emissions, /intervenants, /archives,
                              /a-propos, /contact, /soutenir
src/app/admin/                espace d'administration (protégé)
src/app/media/                fichiers téléversés (R2)
src/components/views/         vues partagées par le site et les aperçus
src/content/                  contenus initiaux (insérés une seule fois dans la base)
src/lib/data/                 base de données, lectures publiques et aperçus
src/lib/admin/                authentification, rôles, journal, validation des formulaires
scripts/admin.mjs             premier administrateur et récupération de compte
scripts/sauvegarde/           outils hors ligne : clés, déchiffrement, restauration
services/sauvegarde/          service de sauvegarde D1/R2 → B2 (Worker séparé, non déployé)
tests/unit/                   tests unitaires
tests/integration/            tests de sécurité HTTP (serveur local)
```

Aucune donnée inventée : un champ vide n'apparaît pas sur le site.
