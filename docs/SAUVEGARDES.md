# Sauvegardes de Kepaar FM — dispositif, mise en service, restauration

> **État : NON ACTIF.** Le code est prêt et testé en local avec des données fictives
> (moteur Workers local, B2 simulé). Aucune ressource Cloudflare n'est créée et aucun compte
> Backblaze n'existe encore.
> Les sauvegardes ne pourront être déclarées actives qu'après la mise en service ci-dessous
> **et** une restauration d'essai réussie depuis les vrais services.

## 1. Principe

| Quoi | Comment | Où | Fréquence |
|---|---|---|---|
| Base D1 (contenus, comptes, journal) | export complet (schéma + lignes), **chiffré** avec la clé publique de la radio | compartiment B2 « base » | chaque nuit, 02:00 UTC |
| Fichiers R2 (affiches, photos, audio) | copie octet pour octet, empreinte SHA-256 vérifiée à l'envoi et relue | compartiment B2 « medias » | rapprochement chaque nuit, 02:30 UTC |
| Contrôle d'intégrité | relecture complète d'1/30 des copies B2 par nuit (tout est relu en 30 jours) | — | chaque nuit |
| Rétention longue | D1 Time Travel (30 jours, intégré à Cloudflare) + versions et verrou d'objets B2 | — | — |

- Le service est un **Worker séparé** (`services/sauvegarde/`). Lui seul détient la clé B2 ;
  le site n'en a aucune. Il lit la même base et le même stockage que le site.
- La clé B2 du service peut **écrire et lire, pas supprimer** ; le verrou d'objets (Object
  Lock) de B2 empêche d'effacer une copie avant la fin de sa durée de conservation.
- L'export de la base est chiffré (RSA-OAEP 4096 + AES-256-GCM). Cloudflare ne détient que la
  clé **publique** : un vol du compte Cloudflare ou B2 ne permet pas de lire les exports.
  La clé **privée** reste hors ligne (voir § 3).
- Les sessions, liens à usage unique et compteurs de connexion ne sont pas sauvegardés
  (les restaurer rouvrirait des accès) : après une restauration, chacun se reconnecte.
- État affiché dans **/admin/sauvegardes** (dernière réussite, erreur, retard au-delà de
  36 heures). Chaque anomalie est inscrite au **journal** (`sauvegarde.alerte`).

## 2. Fichiers

```
services/sauvegarde/wrangler.jsonc    configuration du Worker (identifiants FICTIFS, aucun secret)
services/sauvegarde/src/index.ts      tâches planifiées et file d'attente
services/sauvegarde/src/export-base.ts export logique de D1 (format kfm-base-v1)
services/sauvegarde/src/chiffrement.ts chiffrement des exports (format kfm-sauvegarde-v1)
services/sauvegarde/src/medias.ts     copie R2 → B2 vérifiée, rapprochement, intégrité
services/sauvegarde/src/s3.ts         client S3 (signature AWS v4) pour B2
migrations/0002_sauvegarde_medias.sql suivi de sauvegarde par fichier (table media)
scripts/sauvegarde/cli.mjs            outils HORS LIGNE : clés, déchiffrement, restauration, vérification
tests/unit/sauvegarde-*.test.ts       tests (signature AWS officielle, chaîne complète fictive)
```

## 3. Mise en service (le jour où les comptes existent)

Chaque étape demande l'accord explicite du responsable de la radio. Rien n'est automatique.

1. **Backblaze B2** (compte au nom de la radio, double authentification activée) :
   - créer deux compartiments **privés** (ex. `kepaar-fm-sauvegarde-base`, `kepaar-fm-sauvegarde-medias`)
     avec **versions** et **Object Lock** activés (mode « gouvernance » pour commencer, durée à décider, ex. 30 jours) ;
   - règle de cycle de vie : supprimer les versions masquées après la durée choisie ;
   - créer une clé d'application **limitée à ces deux compartiments**, droits `listFiles`, `readFiles`,
     `writeFiles` **sans** `deleteFiles` ; noter son identifiant et sa clé dans le coffre de mots de passe de la radio ;
   - relever l'adresse S3 et la région (ex. `https://s3.eu-central-003.backblazeb2.com`, `eu-central-003`).
2. **Clés de chiffrement** (sur un poste de confiance, hors ligne de préférence) :
   ```powershell
   $env:KFM_PHRASE_SECRETE = Read-Host "Phrase secrète (16 caractères ou plus)"
   npm run sauvegarde -- cles --dossier D:\cles-kepaar-fm
   Remove-Item Env:KFM_PHRASE_SECRETE
   ```
   - clé privée + phrase secrète : **deux copies dans deux lieux** (ex. clé USB chiffrée au studio
     + coffre de mots de passe d'un second responsable). Jamais dans Git, jamais sur Cloudflare.
   - clé publique : coller son contenu dans `CLE_PUBLIQUE_SAUVEGARDE` (`services/sauvegarde/wrangler.jsonc`).
3. **Cloudflare** (après la création de la base et du stockage du site) :
   - reporter le vrai `database_id` de `kepaar-fm` et les noms de compartiments B2 dans `services/sauvegarde/wrangler.jsonc` ;
   - créer la file : `npx wrangler queues create kepaar-fm-sauvegarde` ;
   - appliquer la migration 0002 à la base en ligne (avec les autres migrations du site) ;
   - saisir les secrets (jamais dans un fichier) :
     ```powershell
     npx wrangler secret put B2_ID_CLE --config services/sauvegarde/wrangler.jsonc
     npx wrangler secret put B2_CLE_APPLICATION --config services/sauvegarde/wrangler.jsonc
     ```
   - déployer le Worker de sauvegarde : `npx wrangler deploy --config services/sauvegarde/wrangler.jsonc`.
4. **Premier passage et vérifications** (voir § 5) — seulement ensuite, considérer les sauvegardes actives.

## 4. Restauration

### Base de données
1. Télécharger le dernier export `base/AAAA-MM/kepaar-fm-base-….kfm` depuis B2 (interface web B2).
2. Déchiffrer et contrôler (poste de confiance) :
   ```powershell
   $env:KFM_PHRASE_SECRETE = Read-Host "Phrase secrète"
   npm run sauvegarde -- dechiffrer --cle D:\cles-kepaar-fm\kepaar-fm-sauvegarde-cle-privee.pem --entree base.kfm --sortie export.json
   npm run sauvegarde -- restaurer --export export.json --sortie restauration
   Remove-Item Env:KFM_PHRASE_SECRETE
   ```
   Le déchiffrement refuse tout fichier altéré ; la restauration vérifie l'intégrité SQLite et
   compare, table par table, le nombre de lignes et une empreinte avec l'export.
3. Créer une **nouvelle** base D1 (ne jamais écraser la base en service), puis :
   `npx wrangler d1 execute <nouvelle-base> --remote --file restauration\restauration-d1.sql`.
4. Pointer le site vers la nouvelle base (`wrangler.jsonc`), redéployer, se reconnecter.
5. Alternative plus rapide pour une erreur récente (< 30 jours) : **D1 Time Travel**
   (`npx wrangler d1 time-travel restore kepaar-fm --timestamp …`), sans passer par B2.

### Fichiers
1. Avec une clé B2 de **lecture** et la base restaurée :
   ```powershell
   $env:KFM_B2_ENDPOINT="https://s3.<région>.backblazeb2.com"; $env:KFM_B2_REGION="<région>"
   $env:KFM_B2_COMPARTIMENT="kepaar-fm-sauvegarde-medias"
   $env:KFM_B2_ID_CLE = Read-Host "Identifiant de clé B2"; $env:KFM_B2_CLE = Read-Host "Clé B2"
   npm run sauvegarde -- recuperer-fichiers --base restauration\base-restauree.sqlite --sortie fichiers
   ```
   Chaque fichier est comparé à l'empreinte enregistrée en base.
2. Renvoyer chaque fichier dans R2 sous la même clé :
   `npx wrangler r2 object put kepaar-fm-medias/<clé> --file fichiers\<clé> --remote`.
3. Contrôle : `npm run sauvegarde -- verifier-fichiers --base … --dossier fichiers`.

Un fichier téléversé après le dernier export de la base n'a pas encore son empreinte dans
cet export (« EMPREINTE INCONNUE ») : il reste récupérable depuis B2 (empreinte stockée avec
la copie).

## 5. Vérifications obligatoires avant de déclarer les sauvegardes actives

À faire avec les vrais comptes (non vérifiable en local) :
1. B2 accepte la signature et l'en-tête `x-amz-checksum-sha256` (refus d'un envoi altéré).
2. Une clé sans `deleteFiles` ne peut ni supprimer ni écraser définitivement une version verrouillée.
3. Copie d'un fichier audio de 500 Mo par le Worker (durée et mémoire dans les limites).
4. Les deux tâches planifiées s'exécutent et `/admin/sauvegardes` affiche les dates.
5. **Restauration complète d'essai** (base + fichiers) dans une base et un stockage NEUFS, puis
   comparaison avec le site en service. Consigner la date et le résultat.
6. Exercice de restauration **au moins une fois par an**, par une autre personne que celle qui a
   mis en place le dispositif.

## 6. Limites connues

- Si le Worker de sauvegarde cesse de s'exécuter, seule la page `/admin/sauvegardes` le montre
  (« En retard ») : il n'y a pas encore d'alerte par courriel. Prévoir une consultation régulière
  ou un service d'alerte (décision à prendre).
- Le code du site est conservé dans un dépôt GitHub privé (depuis le 6 décembre 2026, voir
  [`COMPTES-ET-ACCES.md`](COMPTES-ET-ACCES.md) § 1.3). Ce dépôt ne contient ni la base, ni les
  fichiers téléversés, ni aucun secret : il ne remplace pas les sauvegardes décrites ici.
- Les comptes nécessaires à la mise en service (§ 3) : le compte Cloudflare existe depuis le
  4 décembre 2026 (à cette date, sans ressource et avec R2 non activé) ; le compte Backblaze B2
  n'existe pas. Documentation générale des comptes, des accès et des procédures de transfert :
  `docs/COMPTES-ET-ACCES.md`.
- Une copie B2 altérée reste stockée (et facturée) jusqu'à la fin de son verrou.

## 7. Essais réalisés en local (4 décembre 2026, données fictives)

- Signature S3 conforme aux deux exemples officiels AWS.
- Chaîne complète en Node : export → chiffrement → déchiffrement → restauration identique ;
  refus d'une phrase secrète fausse et d'un fichier altéré ; copie vérifiée, doublon ignoré,
  mauvaise clé refusée, copie altérée détectée et relancée, original perdu signalé.
- Worker exécuté dans le moteur Workers local (wrangler dev) avec D1, R2 et file d'attente
  locaux et un faux service S3 : export chiffré déposé, fichier audio copié identique, état
  enregistré ; export déchiffré et restauré, SQL rejoué dans une base D1 neuve, fichier vérifié
  par empreinte (et altération détectée).
