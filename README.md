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
logo-kepaar-fm.jpg          logo officiel original (ne jamais modifier)
public/images/              ressources publiques (copie identique du logo)
src/app/                    pages et mise en page (App Router)
src/components/brand/       composants liés à l'identité visuelle
src/config/site.ts          nom, fréquence, signature, logo — source unique dans le code
```

Les couleurs officielles sont disponibles en classes Tailwind : `brand-blue`, `brand-green`, `brand-red`, `brand-frame`, `brand-ink`, `brand-white`.
