# Identité officielle de la radio — référence obligatoire

Source de vérité : `logo-kepaar-fm.jpg` (racine du projet, 782 × 452 px, JPEG,
SHA-256 `4892647BE11DDB691C13F0AAE66207BA6C6E74BDD432C15395636CA8E375259C`).
Ce fichier ne doit jamais être modifié, compressé, remplacé, redessiné ni décliné.

## Nom officiel

**Kepaar FM** — K-e-p-a-a-r : un seul « p », deux « a ».

- C'est la graphie relevée sur le logo ; elle prévaut partout (titres, textes, balises `<title>`, métadonnées, alt, référencement).
- « Keppar » est une **faute** : ne jamais l'utiliser dans le contenu.
- Le dossier du projet `keppar-fm` garde l'ancienne orthographe : c'est un nom technique, pas le nom de la radio. Ne pas le renommer sans accord.

## Fréquence

`99.7 FM` (point décimal, espace avant « FM »).

## Signature

`Informer et Eduquer` — exactement ainsi, « Eduquer » sans accent, comme sur le logo.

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
- Nom, fréquence, signature et logo : `src/config/site.ts` (ne pas les réécrire en dur ailleurs).
- Couleurs : classes Tailwind `brand-blue`, `brand-green`, `brand-red`, `brand-frame`, `brand-ink`, `brand-white` (définies dans `src/app/globals.css`).

## Next.js

@AGENTS.md
