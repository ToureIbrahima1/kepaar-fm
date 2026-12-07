# Développer sur le projet Kepaar FM — installation et travail en local

Ce guide permet à un développeur collaborateur d'installer le projet, de le lancer, de le
tester et de le modifier **sur son poste**, sans aucun compte Cloudflare ni Backblaze.
Rien de ce qui suit ne touche aux services en ligne. Les modifications sont proposées par
Pull Request et fusionnées par le propriétaire du dépôt
([`../README.md`](../README.md), « Collaboration et contributions ») ; la mise en ligne et
l'exploitation relèvent du propriétaire et de la radio ([`EXPLOITATION.md`](EXPLOITATION.md)).

Documents liés :
- [`../README.md`](../README.md) : présentation, technologies, services ;
- [`ARCHITECTURE.md`](ARCHITECTURE.md) : fonctionnement du site, de l'administration et de la sécurité ;
- [`EXPLOITATION.md`](EXPLOITATION.md) : services, déploiement prévu, migrations, maintenance, diagnostic (propriétaire et radio) ;
- [`SAUVEGARDES.md`](SAUVEGARDES.md) et [`COMPTES-ET-ACCES.md`](COMPTES-ET-ACCES.md) ;
- [`../CLAUDE.md`](../CLAUDE.md) : **règles du projet** (identité de la radio, contenus officiels,
  interdits). À lire avant toute modification.

## 1. Récupérer le dépôt

Le dépôt est **privé** : https://github.com/ToureIbrahima1/kepaar-fm (branche `main`).
L'accès est accordé par le propriétaire du dépôt (invitation de collaborateur sur GitHub ;
voir [`../README.md`](../README.md), « Collaboration et contributions »). Une fois
l'invitation acceptée :

```bash
git clone https://github.com/ToureIbrahima1/kepaar-fm.git
cd kepaar-fm
```

Git demande alors de se connecter à GitHub avec **son propre** compte (fenêtre du navigateur
ou gestionnaire d'identifiants). Ne jamais utiliser le compte d'une autre personne.

## 2. Prérequis

| Outil | Version | Remarque |
|---|---|---|
| Node.js | **26.14.0 ou plus** (`.nvmrc`, champ `engines` de `package.json`) | npm 11 est fourni avec |
| Git | récent | le dépôt impose des fins de ligne LF (`.gitattributes`) |
| Navigateur | récent | pour le site et l'administration |

Aucun compte Cloudflare, Backblaze ou GitHub n'est nécessaire pour **travailler en local**.

Wrangler (outil Cloudflare inclus dans les dépendances) doit être utilisé sans envoi de
statistiques : `WRANGLER_SEND_METRICS=false` dans l'environnement, ou une fois pour toutes
`npx wrangler telemetry disable`.

## 3. Installer les dépendances

```bash
npm ci
```

`npm ci` installe **exactement** les versions de `package-lock.json` (environ 1 à 2 minutes,
611 paquets). Ne pas utiliser `npm install` pour une simple installation : il peut modifier
`package-lock.json`. Versions figées volontairement : Next.js **16.4.6** (la 16.5 est
incompatible avec `@opennextjs/cloudflare` 1.20.19), OpenNext 1.20.19, Wrangler 4.171.0.

## 4. Variables d'environnement

**Aucune variable n'est nécessaire** pour lancer le site et l'administration en local : les
sessions reposent sur des jetons aléatoires dont seule l'empreinte est en base.

Le fichier [`.dev.vars.example`](../.dev.vars.example) est un **modèle sans secret** (valeurs
volontairement inutilisables). Il ne sert qu'au futur service de sauvegarde (non configuré) :
le moment venu, il sera copié en `.dev.vars` (ignoré par Git) et complété avec les valeurs
conservées dans le coffre de mots de passe de la radio. Ne jamais enregistrer `.dev.vars` ni un
fichier `.env` dans Git, ni les envoyer par courriel ou messagerie.

## 5. Initialiser les données locales

```bash
npm run db:migrate:local
```

Crée la base D1 locale dans `.wrangler/state/v3/d1/` et applique `migrations/0001_schema.sql`
et `migrations/0002_sauvegarde_medias.sql`. Le stockage R2 local (fichiers téléversés) est dans
`.wrangler/state/v3/r2/`. Tout `.wrangler/` est ignoré par Git.

Au **premier affichage** d'une page, la base reçoit automatiquement les contenus officiels
de `src/content/` (émissions, intervenants, textes, contact, soutien), une seule fois
(`ensureSeeded()`, `src/lib/data/seed.ts`). Ensuite, la base fait foi.

Créer le premier compte administrateur **local** :

```bash
npm run admin:creer -- --email adresse@exemple.test --nom "Prénom Nom"
```

Le script crée le compte **sans mot de passe** et affiche un lien d'invitation à usage unique
(7 jours), par défaut sur `http://localhost:3000`. Ouvrir ce lien pour choisir le mot de passe
(12 caractères minimum). Pour un lien valable sur l'aperçu Workers, ajouter
`--site http://localhost:8787`. Lien de réinitialisation d'un compte local existant :
`npm run admin:lien -- --email adresse@exemple.test`.

**Repartir d'une base locale vide** : arrêter les serveurs, supprimer le dossier
`.wrangler/state/` (cela efface toutes les données **locales** : comptes, contenus modifiés,
fichiers téléversés), puis relancer `npm run db:migrate:local`.

## 6. Lancer le site

| Commande | Adresse | Usage |
|---|---|---|
| `npm run dev` | http://localhost:3000 (administration : `/admin`) | développement courant, rechargement à chaud |
| `npm run cf:build` puis `npm run cf:preview` | http://localhost:8787 | site construit et exécuté dans le moteur Cloudflare Workers local (`workerd`), au plus près de la production ; **aucun déploiement** |

`next dev` et l'aperçu Workers utilisent la **même** base locale (`.wrangler/state/v3`).

## 7. Tester

À lancer dans cet ordre avant chaque enregistrement (commit) :

```bash
npm run typecheck    # next typegen (types des routes) puis tsc --noEmit
npm run lint         # ESLint (configuration Next.js)
npm test             # tests unitaires : node --test tests/unit/ (38 tests)
npm run build        # construction Next.js
npm run cf:build     # construction Cloudflare Workers (OpenNext) → .open-next/
```

Tests de sécurité HTTP (78 vérifications), avec l'aperçu en marche dans un autre terminal :

```bash
npm run cf:preview                                          # terminal 1
npm run test:integration -- --site http://localhost:8787    # terminal 2
```

Le test d'intégration crée dans la base **locale** un compte fictif par rôle (sans mot de passe),
des contenus et fichiers d'essai, vérifie les accès anonymes, refusés et autorisés, puis supprime
tout. Il refuse toute adresse autre que `localhost`. Résultat attendu : `78/78 vérifications réussies`.

Ce que couvrent les tests : [`ARCHITECTURE.md`](ARCHITECTURE.md), section « Tests ».
Ne jamais supprimer ni affaiblir un test pour obtenir un résultat positif.

## 8. Erreurs fréquentes

| Symptôme | Cause | Solution |
|---|---|---|
| `Cannot find name 'PageProps'` (ou `LayoutProps`) lors de `npx tsc` | types des routes non générés | lancer `npm run typecheck`, qui exécute `next typegen` avant `tsc` |
| Avertissement `EBADENGINE` à l'installation, puis erreurs au lancement | Node.js plus ancien que la version exigée | installer Node.js 26.14 ou plus (`.nvmrc`) |
| `npm warn install-scripts … esbuild … workerd … not yet covered by allowScripts` | npm 11 n'exécute pas ces scripts d'installation sans approbation | sans conséquence constatée : constructions et aperçu fonctionnent. Ne pas approuver de script sans l'avoir examiné |
| `WARN While OpenNext may function on Windows…` | OpenNext est surtout testé sous Linux et macOS | avertissement attendu sous Windows ; la production tourne sur Cloudflare, pas sur le poste |
| Port 8787 (ou 3000) déjà utilisé après l'arrêt de l'aperçu | sous Windows, un processus `workerd.exe` ou `node.exe` peut survivre à l'arrêt de `npm` | fermer ce processus (Gestionnaire des tâches) ; vérifier avec `Get-NetTCPConnection -LocalPort 8787 -State Listen` en PowerShell |
| `ÉCHEC déroulement du scénario — TypeError: fetch failed` dans `test:integration` | connexion locale interrompue entre le script et l'aperçu (constaté de façon intermittente sous Windows, la requête n'atteint pas le serveur) | vérifier que l'aperçu répond encore, puis relancer le test ; seul un résultat `78/78` est valable |
| Erreur de base de données au premier affichage d'une page | migrations locales non appliquées (base locale absente ou incomplète) | `npm run db:migrate:local`, puis recharger la page |
| Lien d'invitation ouvert sur le mauvais port | le lien vise `localhost:3000` par défaut | ajouter `--site http://localhost:8787` pour l'aperçu Workers |
| Avertissements `LF will be replaced by CRLF` (ou l'inverse) | réglage `core.autocrlf` du poste | sans effet : `.gitattributes` impose LF dans le dépôt et marque les images comme binaires |
| Navigation interne en `307` vers `?_rsc` dans un outil de vérification des codes HTTP | requête réduite à l'en-tête `RSC: 1` | normal ; voir [`ARCHITECTURE.md`](ARCHITECTURE.md), « Anomalie connue » |
| Une recherche D1 avec `LIKE` échoue sur une clé de fichier | D1 limite les motifs `LIKE` à 50 caractères | utiliser `instr()` |

## 9. Règles à respecter en modifiant le projet

Résumé ; le détail fait foi dans [`../CLAUDE.md`](../CLAUDE.md).

- **Identité** : « Kepaar FM » (jamais « Keppar »), `99.7 FM`, « Informer et Eduquer » ; valeurs
  lues dans `src/config/site.ts`. Le logo et les affiches ne sont **jamais** modifiés, compressés,
  recadrés ni redessinés (empreintes SHA-256 dans `CLAUDE.md`).
- **Contenus** : uniquement ceux fournis par la radio ; aucune donnée inventée (biographie, date,
  horaire, enregistrement, durée). Pas de formulaire de contact, pas de paiement intégré.
- **Sécurité de `/admin`** : toute nouvelle page, route ou action serveur vérifie elle-même la
  session et le droit (`requirePermission`…) ; `tests/unit/admin-guards.test.ts` le contrôle.
  Toute modification de contenu est inscrite au journal.
- **Fichiers téléversés** : `/media/…` ne sert que les fichiers publiés ; l'administration et les
  aperçus passent par `/admin/media/…`.
- **Secrets** : aucun dans le code, la documentation ou Git (`.gitignore` exclut `.dev.vars`,
  `.env*`, bases locales, exports, clés).
- **Cloudflare** : aucune commande `--remote` ni déploiement sans l'accord explicite de la radio.
- **Lecteur audio** : `PlayerProvider` reste dans `src/app/(site)/layout.tsx` (lecture continue
  pendant la navigation).
