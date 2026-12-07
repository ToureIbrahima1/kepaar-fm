#!/usr/bin/env node
// Sauvegardes de Kepaar FM — opérations HORS LIGNE, sur le poste d'un responsable.
// Procédure complète : docs/SAUVEGARDES.md. Aucune de ces commandes ne contacte Cloudflare.
//
//   npm run sauvegarde -- cles --dossier <dossier-hors-ligne>
//   npm run sauvegarde -- dechiffrer --cle <cle-privee.pem> --entree <fichier.kfm> --sortie <export.json>
//   npm run sauvegarde -- restaurer --export <export.json> --sortie <dossier>
//   npm run sauvegarde -- recuperer-fichiers --base <base-restauree.sqlite> --sortie <dossier>
//   npm run sauvegarde -- verifier-fichiers --base <base-restauree.sqlite> --dossier <dossier>
//
// La phrase secrète et les clés B2 sont lues dans les variables d'environnement
// (jamais sur la ligne de commande, qui reste dans l'historique) :
//   KFM_PHRASE_SECRETE, KFM_B2_ENDPOINT, KFM_B2_REGION, KFM_B2_COMPARTIMENT, KFM_B2_ID_CLE, KFM_B2_CLE.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { dechiffrer, genererCles, restaurerBase } from "./lib.mjs";
import { s3Client } from "../../services/sauvegarde/src/s3.ts";

const [commande, ...reste] = process.argv.slice(2);
const opt = (nom) => {
  const i = reste.indexOf(`--${nom}`);
  if (i < 0 || !reste[i + 1]) throw new Error(`Option manquante : --${nom}`);
  return reste[i + 1];
};
const phrase = () => {
  const p = process.env.KFM_PHRASE_SECRETE;
  if (!p) throw new Error("Variable KFM_PHRASE_SECRETE absente (phrase secrète de la clé privée).");
  return p;
};
const sha256Fichier = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const MEDIA_KEY = /^(images|audio)\/[0-9a-f-]{36}\.[a-z0-9]{2,4}$/;

async function main() {
  switch (commande) {
    case "cles": {
      const dossier = opt("dossier");
      const sortiePrivee = path.join(dossier, "kepaar-fm-sauvegarde-cle-privee.pem");
      if (fs.existsSync(sortiePrivee)) throw new Error("Une clé privée existe déjà dans ce dossier : refus de l'écraser.");
      const { publicKey, privateKey } = genererCles(phrase());
      fs.mkdirSync(dossier, { recursive: true });
      fs.writeFileSync(sortiePrivee, privateKey, { mode: 0o600, flag: "wx" });
      fs.writeFileSync(path.join(dossier, "kepaar-fm-sauvegarde-cle-publique.pem"), publicKey, { flag: "wx" });
      console.log(`Clés créées dans ${dossier}.`);
      console.log("- Clé PRIVÉE : à conserver hors ligne (2 copies, 2 lieux), jamais dans Git ni sur Cloudflare.");
      console.log("- Clé PUBLIQUE : à copier dans CLE_PUBLIQUE_SAUVEGARDE (services/sauvegarde/wrangler.jsonc).");
      return;
    }
    case "dechiffrer": {
      const { clair, entete } = dechiffrer(fs.readFileSync(opt("entree")), fs.readFileSync(opt("cle"), "utf8"), phrase());
      fs.writeFileSync(opt("sortie"), clair, { flag: "wx" });
      console.log(`Déchiffré et vérifié (SHA-256 ${entete.sha256Clair}, créé le ${entete.creeLe}).`);
      return;
    }
    case "restaurer": {
      const exportBase = JSON.parse(fs.readFileSync(opt("export"), "utf8"));
      const dossier = opt("sortie");
      fs.mkdirSync(dossier, { recursive: true });
      const base = path.join(dossier, "base-restauree.sqlite");
      if (fs.existsSync(base)) throw new Error(`${base} existe déjà : choisissez un dossier vide.`);
      const r = await restaurerBase(exportBase, base);
      fs.writeFileSync(path.join(dossier, "restauration-d1.sql"), r.sql, { flag: "wx" });
      for (const c of r.controles) console.log(`${c.ok ? "OK    " : "ÉCHEC "} ${c.controle}${c.lignes !== undefined ? ` (${c.lignes} lignes)` : ""}`);
      console.log(r.ok ? `Restauration vérifiée. Fichier pour une NOUVELLE base D1 : ${path.join(dossier, "restauration-d1.sql")}` : "RESTAURATION INCOMPLÈTE : ne pas utiliser.");
      process.exitCode = r.ok ? 0 : 1;
      return;
    }
    case "recuperer-fichiers":
    case "verifier-fichiers": {
      const db = new DatabaseSync(opt("base"), { readOnly: true });
      const lignes = db.prepare("SELECT key, sha256 FROM media ORDER BY key").all();
      db.close();
      const dossier = opt(commande === "recuperer-fichiers" ? "sortie" : "dossier");
      const s3 =
        commande === "recuperer-fichiers"
          ? s3Client({ endpoint: process.env.KFM_B2_ENDPOINT, region: process.env.KFM_B2_REGION, accessKeyId: process.env.KFM_B2_ID_CLE, secretAccessKey: process.env.KFM_B2_CLE })
          : null;
      let ok = 0;
      let ko = 0;
      for (const { key, sha256 } of lignes) {
        if (!MEDIA_KEY.test(key)) throw new Error(`Clé inattendue : ${key}`);
        const fichier = path.join(dossier, ...key.split("/"));
        if (s3) {
          const flux = await s3.get(process.env.KFM_B2_COMPARTIMENT, key);
          if (!flux) {
            console.log(`ABSENT de B2 : ${key}`);
            ko += 1;
          } else {
            fs.mkdirSync(path.dirname(fichier), { recursive: true });
            fs.writeFileSync(fichier, Buffer.from(await new Response(flux).arrayBuffer()));
          }
        }
        if (!fs.existsSync(fichier)) continue;
        const reel = sha256Fichier(fichier);
        if (sha256 && reel === sha256) ok += 1;
        else {
          console.log(`${sha256 ? "EMPREINTE DIFFÉRENTE" : "EMPREINTE INCONNUE"} : ${key}`);
          ko += 1;
        }
      }
      console.log(`${ok} fichier(s) identiques à l'original, ${ko} problème(s), ${lignes.length} attendu(s).`);
      process.exitCode = ko === 0 && ok === lignes.length ? 0 : 1;
      return;
    }
    default:
      console.log("Commandes : cles, dechiffrer, restaurer, recuperer-fichiers, verifier-fichiers (voir docs/SAUVEGARDES.md).");
      process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(`Erreur : ${e.message}`);
  process.exitCode = 1;
});
