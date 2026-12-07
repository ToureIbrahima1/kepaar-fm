# Comptes techniques et accès de Kepaar FM

Ce document décrit les comptes externes du projet : leur rôle, leur adresse de connexion, et les
procédures pour les sécuriser, les récupérer et les transférer à la radio. Il s'adresse aux
responsables de la radio et au propriétaire du dépôt.

> **Règle absolue.** Ce document ne contient **jamais** de mot de passe, de code de
> vérification, de code de récupération, de clé d'API, de jeton ni de numéro de téléphone.
> Les secrets se conservent dans le coffre de mots de passe de la radio (§ 5).
>
> **L'état réel des comptes n'est pas consigné dans ce dépôt** : moyens de récupération en
> place, validation en deux étapes, sessions ouvertes, membres, avancement des actions
> ci-dessous, noms des responsables et journal des opérations. Ces informations sont suivies
> par les responsables de la radio, hors de Git.

Documents liés :
- [`../README.md`](../README.md) : présentation du projet ;
- [`ARCHITECTURE.md`](ARCHITECTURE.md) : hébergement prévu sur Cloudflare et condition de
  livraison ;
- [`SAUVEGARDES.md`](SAUVEGARDES.md) : sauvegardes, avec Backblaze B2 ;
- [`EXPLOITATION.md`](EXPLOITATION.md) : état des services et mise en ligne prévue ;
- [`DEMARRAGE.md`](DEMARRAGE.md) : développement local ;
- [`../CLAUDE.md`](../CLAUDE.md) : règles du projet.

## 1. Comptes

### 1.1 Adresse e-mail technique — Yahoo

| Élément | Valeur |
|---|---|
| Adresse | `kepaarfm@yahoo.com` |
| Fonction | adresse **dédiée exclusivement** à Kepaar FM ; identifiant des comptes techniques (Cloudflare, puis les suivants) et destinataire de leurs alertes et codes de connexion |
| Connexion | https://login.yahoo.com |
| Boîte de réception | https://mail.yahoo.com |
| Nom affiché | Kepaar FM |
| Moyens d'accès et de récupération | mot de passe, téléphone de récupération, e-mail de secours, validation en deux étapes et codes de récupération : **tous au nom de la radio**, conservés dans le coffre (§ 5). Les renseignements demandés lors d'une récupération (par exemple la date de naissance déclarée) se conservent aussi dans le coffre |

**Dépendance.** Les codes de connexion des autres comptes arrivent dans cette boîte. Qui
contrôle la boîte Yahoo contrôle donc aussi ces comptes : elle doit être sécurisée en premier
(S1) et transférée en premier (T1 à T3).

**Inactivité.** Yahoo désactive les comptes restés trop longtemps sans connexion. Relever la
durée exacte sur les pages d'aide officielles de Yahoo, puis prévoir une connexion régulière par
un responsable de la radio. Une désactivation ferait perdre l'accès aux comptes qui envoient
leurs codes de connexion à cette adresse.

**Messages sensibles.** Certains messages des services (vérification d'adresse, alertes) peuvent
contenir des liens à usage unique. Ne jamais les recopier dans le projet ni les transmettre ;
décider avec la radio de leur conservation ou de leur suppression.

### 1.2 Cloudflare

| Élément | Valeur |
|---|---|
| Identifiant de connexion | `kepaarfm@yahoo.com` |
| Fonction | hébergement du site (Workers via OpenNext), base D1, stockage R2 des affiches, photos et archives audio ; plus tard, domaine et DNS (voir [`ARCHITECTURE.md`](ARCHITECTURE.md)) |
| Connexion | https://dash.cloudflare.com |
| Account ID | `57769470c53c8d8e5ecd8b48567f5cf1`. Identifiant public du compte, **pas un secret** |
| Validation en deux étapes | Cloudflare peut envoyer un code à l'adresse de connexion : la sécurité du compte dépend alors de celle de la boîte Yahoo. Une application d'authentification au nom de la radio est plus sûre (T4) |
| Membres | au moins **deux Super Administrators** de la radio, chacun avec sa propre adresse et sa validation en deux étapes (T4) |
| Accès techniques | tout accès donné à un outil (connecteur d'assistant, Wrangler, jeton d'API, application autorisée) est recensé et révocable (T5) |

Les besoins d'hébergement (forfait, ressources) sont décrits dans
[`ARCHITECTURE.md`](ARCHITECTURE.md) et [`SAUVEGARDES.md`](SAUVEGARDES.md) ; le forfait souscrit,
les moyens de paiement et les ressources existantes se constatent dans le tableau de bord.

### 1.3 GitHub (dépôt du code source)

| Élément | Valeur |
|---|---|
| Dépôt | https://github.com/ToureIbrahima1/kepaar-fm, **privé**, branche principale `main` |
| Fonction | code source, documentation et historique ; **aucun** secret, aucune base, aucun fichier téléversé |
| Détenteur actuel | le compte GitHub `ToureIbrahima1` (propriétaire du dépôt) |
| Accès d'un développeur | sur invitation du propriétaire : **Settings → Collaborators → Add people**. Sur un dépôt privé de compte personnel, un collaborateur a obligatoirement l'accès en écriture (lecture seule impossible) ; des droits plus fins demandent une organisation GitHub. Méthode de travail : branches et Pull Requests, fusion par le propriétaire seul ([`../README.md`](../README.md), « Collaboration et contributions ») |
| Visibilité | doit rester **privée** ; ne jamais la changer sans décision de la radio |
| Sécurité recommandée | validation en deux étapes sur chaque compte ayant accès ; chaque développeur utilise **son propre** compte |

**Transmission à la radio.** Tant que le dépôt appartient à un compte personnel, la radio ne le
maîtrise pas seule. La radio décide s'il doit être transféré à un compte ou à une organisation
GitHub à son nom (**Settings → General → Danger Zone → Transfer ownership**, par le propriétaire
actuel), avec au moins deux propriétaires côté radio (T6).

## 2. Services prévus

| Service | Rôle | Référence |
|---|---|---|
| Nom de domaine et DNS | adresse publique du site ; DNS géré par Cloudflare | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| Workers Paid (Cloudflare) | nécessaire au site, car le calcul des mots de passe dépasse les limites de l'offre gratuite | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| R2 (Cloudflare) | stockage des affiches, photos et audio ; son activation peut demander un moyen de paiement | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| Ressources du site (Worker, bases D1, compartiments R2, file d'attente) | site, administration et sauvegardes ; `wrangler.jsonc` ne contient que des identifiants fictifs tant qu'elles ne sont pas créées | [`ARCHITECTURE.md`](ARCHITECTURE.md), [`SAUVEGARDES.md`](SAUVEGARDES.md) |
| Backblaze B2 | sauvegardes hors Cloudflare | [`SAUVEGARDES.md`](SAUVEGARDES.md) |
| Coffre de mots de passe de la radio | conservation de tous les secrets | § 5 |
| Dépôt Git distant (GitHub, privé) | copie du code, historique, accès des techniciens ; **en place** depuis le 6 décembre 2026 | § 1.3 |
| Connexion de Wrangler au compte | nécessaire pour déployer ; accès à révoquer ou réattribuer à la fin d'une intervention (T5) | — |

Toute création de service, souscription ou activation payante demande l'accord explicite de la
radio.

## 3. Sécurisation des comptes

À faire dès la création d'un compte, avant toute utilisation réelle.

| N° | Action |
|---|---|
| S1 | Activer la validation en deux étapes sur Yahoo `kepaarfm@yahoo.com` |
| S2 | Choisir le coffre de mots de passe de la radio et y ranger les mots de passe Yahoo et Cloudflare, ainsi que les renseignements de récupération |
| S3 | Fermer toute session ouverte sur un appareil ou un navigateur qui n'appartient pas à la radio (outils de développement compris) |

**S1 — Validation en deux étapes Yahoo**
1. Se connecter à https://login.yahoo.com, puis ouvrir **Sécurité du compte**.
2. Activer la **validation en deux étapes**. Préférer une **application d'authentification**
   installée sur un appareil de la radio. Éviter un SMS vers un numéro qui n'appartient pas à la
   radio.
3. Générer les codes de récupération éventuels et les ranger **uniquement** dans le coffre (S2).
4. Vérifier : se déconnecter, se reconnecter, et constater que le second facteur est demandé.

**S2 — Coffre de mots de passe**
1. Choisir l'outil avec la radio : gestionnaire de mots de passe au nom de la radio, avec un
   partage possible entre deux personnes.
2. Créer une entrée par compte : Yahoo et Cloudflare, puis les suivants.
3. Y saisir les mots de passe en personne, sans les transmettre par message.
4. Vérifier : un second détenteur ouvre le coffre et lit les entrées.

**S3 — Sessions ouvertes**
- Risque : une session ouverte sur la boîte Yahoo donne accès aux codes de connexion des autres
  comptes.
- Action : dans chaque navigateur concerné, ouvrir le menu du compte et choisir **Se
  déconnecter**. Vérifier ensuite, depuis la page **Sécurité du compte** de Yahoo, la liste des
  appareils ou sessions récentes.
- Vérifier : recharger https://mail.yahoo.com dans ce navigateur ; la page de connexion doit
  apparaître.

## 4. Transfert des comptes à la radio

Un compte est **entièrement transféré** seulement lorsque la radio maîtrise **seule** tous
ses moyens d'accès et de récupération :
- mot de passe ;
- téléphone ;
- e-mail de secours ;
- validation en deux étapes ;
- codes de récupération ;
- accès donnés à des outils.

Tant qu'une action ci-dessous n'est pas faite et vérifiée, le compte n'est **pas transféré**,
même si le site est livré. Cette condition fait partie de l'autonomie complète exigée par
[`../CLAUDE.md`](../CLAUDE.md) et [`ARCHITECTURE.md`](ARCHITECTURE.md).

| N° | Compte | Action |
|---|---|---|
| T1 | Yahoo `kepaarfm@yahoo.com` | remplacer tout téléphone de récupération qui n'appartient pas à la radio par celui d'un responsable de Kepaar FM |
| T2 | Yahoo `kepaarfm@yahoo.com` | faire changer le mot de passe par le responsable, puis le ranger dans le coffre de la radio |
| T3 | Yahoo `kepaarfm@yahoo.com` | réinitialiser la validation en deux étapes et les codes de récupération au nom de la radio ; retirer tout appareil ou toute application d'authentification extérieurs à la radio |
| T4 | Cloudflare | ajouter un responsable de la radio comme Super Administrator avec sa propre adresse et sa validation en deux étapes ; faire changer le mot de passe de l'utilisateur `kepaarfm@yahoo.com` et le ranger dans le coffre |
| T5 | Cloudflare, Yahoo et outils | révoquer, ou réattribuer à la radio, tous les accès techniques détenus par un intervenant extérieur : connecteurs d'outils, jetons d'API, Wrangler, sessions de navigateur |
| T6 | GitHub | décider avec la radio du détenteur du dépôt (compte ou organisation de la radio, au moins deux propriétaires) ; à chaque fin d'intervention, retirer le collaborateur et révoquer les autorisations d'outils (§ 4.4) |

Ordre conseillé : S1 à S3, puis T1 à T3 (Yahoo), puis T4 à T6. Les codes de connexion
Cloudflare arrivent dans la boîte Yahoo : celle-ci doit d'abord appartenir à la radio.

Les mêmes actions s'appliquent à chaque changement de technicien.

### 4.1 Procédure pour T1, T2 et T3 (Yahoo)

Le responsable de la radio fait ces opérations lui-même, sur son appareil, avec le technicien à
ses côtés si besoin.

1. Se connecter à https://login.yahoo.com, puis ouvrir **Sécurité du compte**.
2. **Téléphone** : ajouter le numéro du responsable et le valider avec le code reçu par SMS.
   Ensuite seulement, **supprimer** tout numéro qui n'appartient pas à la radio.
3. **Mot de passe** : en choisir un nouveau, généré par le coffre, et l'y enregistrer.
4. **Validation en deux étapes** : la configurer sur le téléphone du responsable. Générer de
   nouveaux codes de récupération et les ranger dans le coffre (§ 5).
5. Ouvrir **Activité récente** et **Appareils connectés** ; déconnecter tous les appareils
   sauf celui du responsable.

**Vérification T1–T3** : le transfert n'est validé que si **tous** les points sont constatés
par le responsable.

- [ ] La page Sécurité du compte n'affiche **que** des numéros et adresses de la radio.
- [ ] **Essai réel de récupération** : depuis un navigateur privé, choisir « Mot de passe
      oublié ». Le code arrive bien sur le téléphone du responsable, et sur aucun autre.
- [ ] Connexion réussie avec le nouveau mot de passe tiré du coffre, sans l'aide du technicien.
- [ ] La validation en deux étapes demande bien une confirmation sur l'appareil du responsable.
- [ ] Les codes de récupération sont présents dans le coffre, et personne en dehors de la radio
      n'en a de copie.
- [ ] Aucun appareil extérieur à la radio n'apparaît dans les appareils connectés.

### 4.2 Procédure pour T4 (Cloudflare : administrateur de la radio)

Prérequis : T1 à T3 faits, car les codes de connexion arrivent dans la boîte Yahoo.

1. Le responsable crée son **propre** utilisateur Cloudflare avec sa propre adresse e-mail,
   puis active sa validation en deux étapes (application d'authentification de préférence).
2. Connecté en `kepaarfm@yahoo.com`, ouvrir **Manage Account → Members**
   (https://dash.cloudflare.com/?to=/:account/members), puis choisir **Invite members**.
   Saisir l'adresse du responsable, avec une politique sur tout le compte et le rôle
   **Super Administrator**. Valider l'invitation.
3. Le responsable accepte l'invitation reçue par e-mail.
4. Le responsable se connecte en `kepaarfm@yahoo.com` et change son mot de passe depuis
   la page de profil (**My Profile**). Il range le nouveau mot de passe dans le coffre.
5. Décider avec la radio du second facteur de `kepaarfm@yahoo.com` : code par e-mail, si la
   boîte appartient à la radio, ou application d'authentification de la radio.
6. Cloudflare recommande au moins deux Super Administrators : prévoir un second responsable
   (§ 6).

**Vérification T4** :
- [ ] La page **Members** liste le ou les responsables de la radio comme Super Administrator,
      statut accepté, validation en deux étapes indiquée comme active.
- [ ] Aucun membre n'appartient à un intervenant extérieur sans raison ; sinon, le retirer
      (**… → Remove member**).
- [ ] Le responsable se connecte avec son propre utilisateur, sans l'aide du technicien, et
      voit le compte `57769470c53c8d8e5ecd8b48567f5cf1`.
- [ ] Connexion en `kepaarfm@yahoo.com` réussie avec le mot de passe du coffre ; le code arrive
      dans la boîte Yahoo, contrôlée par la radio.

### 4.3 Procédure pour T5 (révocation des accès techniques)

1. **Applications autorisées, côté Cloudflare** : connecté en `kepaarfm@yahoo.com`, ouvrir
   **Profile → Access Management → Connected Applications**
   (https://dash.cloudflare.com/profile/access-management/authorization). Repérer chaque
   application autorisée par un intervenant extérieur (par exemple un connecteur d'assistant)
   et choisir **Revoke**. Faire de même pour toute autorisation inconnue.
2. **Connecteurs, côté outil** : dans les réglages de l'outil concerné, déconnecter Cloudflare.
   Si la radio veut garder cet outil, le reconnecter depuis un compte de la radio.
3. **Jetons d'API** : dans **My Profile → API Tokens**, vérifier la liste et supprimer tout
   jeton créé par un intervenant extérieur.
4. **Wrangler** : révoquer son autorisation à l'étape 1, puis lancer `npx wrangler logout` sur
   le poste de l'intervenant.
5. **Sessions de navigateur** : déconnecter Yahoo et Cloudflare dans tous les navigateurs de
   l'intervenant, y compris ceux de ses outils (S3).
6. **Option, réglage de compte** : dans **Manage Account → Members → Settings**, l'option
   **Public OAuth App access** empêche les **nouvelles** autorisations d'applications. Elle ne
   révoque pas celles qui existent déjà. À décider par la radio.

**Vérification T5** :
- [ ] **Connected Applications** ne contient aucune application autorisée par un intervenant
      extérieur.
- [ ] **API Tokens** ne contient aucun jeton d'un intervenant extérieur.
- [ ] Le connecteur Cloudflare n'apparaît plus dans les outils de l'intervenant.
- [ ] https://mail.yahoo.com et https://dash.cloudflare.com affichent la page de connexion dans
      les navigateurs de l'intervenant.
- [ ] L'intervenant confirme par écrit n'avoir conservé aucun mot de passe, code, lien à usage
      unique ni jeton, sous quelque forme que ce soit.

**Suivi.** La date, l'action, le responsable et le résultat de chaque vérification sont
consignés par la radio, **hors de ce dépôt**. Ne noter ni numéro ni code.

### 4.4 Procédure pour T6 (accès à GitHub)

1. **Collaborateurs** : le propriétaire du dépôt ouvre **Settings → Collaborators** et retire
   tout développeur dont l'intervention est terminée.
2. **Applications autorisées** : chaque titulaire d'un compte ayant eu accès au dépôt vérifie
   **Settings → Applications** (onglets *Authorized OAuth Apps*, *Authorized GitHub Apps*,
   *Installed GitHub Apps*) et révoque les autorisations d'outils devenues inutiles (par
   exemple un connecteur d'assistant).
3. **Identifiants sur un poste** : sur un poste qui n'appartient plus au projet, supprimer les
   identifiants GitHub enregistrés par Git (sous Windows : Gestionnaire d'identifiants, entrée
   `git:https://github.com`) et, si l'outil GitHub en ligne de commande a été utilisé,
   `gh auth logout`.
4. **Transfert éventuel du dépôt** : décision de la radio (§ 1.3). Après un transfert, chaque
   développeur met à jour l'adresse du dépôt dans son clone (`git remote set-url origin …`).

**Vérification T6** :
- [ ] La liste des collaborateurs ne contient que des personnes autorisées par la radio.
- [ ] Le dépôt est toujours **privé**.
- [ ] Aucun outil d'un intervenant extérieur n'a encore d'autorisation sur les comptes ayant accès.

## 5. Conservation et transmission des secrets

- **Coffre** : un gestionnaire de mots de passe au nom de la radio, avec une entrée par
  compte (mot de passe, renseignements de récupération, codes de récupération, notes).
- **Deux personnes** de la radio doivent pouvoir ouvrir le coffre, pour qu'une absence ne
  bloque rien (§ 6).
- **Transmission** : en personne, ou par le partage intégré au coffre. Jamais par e-mail,
  SMS, WhatsApp, capture d'écran ni papier laissé au studio.
- Ce dépôt Git, ses documents et les sauvegardes du projet ne contiennent **aucun** secret.
  Les clés de chiffrement des sauvegardes suivent la même règle ([`SAUVEGARDES.md`](SAUVEGARDES.md)).

## 6. Rôles à pourvoir par la radio

Les noms et coordonnées des personnes ne sont pas consignés dans ce dépôt.

| Rôle | Accès |
|---|---|
| Responsable principal des comptes | Yahoo, Cloudflare (Super Administrator), coffre ; propriétaire du dépôt GitHub une fois celui-ci transmis à la radio |
| Second responsable | coffre, second Super Administrator Cloudflare, second propriétaire GitHub |
| Responsable technique (développeur ou technicien) | accès accordés pour une intervention (collaborateur GitHub, membre Cloudflare), puis révoqués (T5, T6) |
