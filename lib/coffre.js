// Coffre : données privées (demandes de contact, réglages) enregistrées CHIFFRÉES dans le
// dépôt GitHub, qui est public. Sans la clé, le fichier est illisible.
// Clé de chiffrement : SECRET_DONNEES si elle existe, sinon dérivée de GITHUB_TOKEN.
// Attention : si GITHUB_TOKEN change sans SECRET_DONNEES, les anciennes données ne sont plus lisibles.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { BRANCHE_PRIVEE, ecrireFichier, lireFichier } from "./github.js";

function cle() {
  const base = process.env.SECRET_DONNEES || process.env.GITHUB_TOKEN || (process.env.VERCEL ? "" : "essai-local");
  if (!base) throw new Error("Enregistrement impossible : la clé GITHUB_TOKEN n'est pas encore ajoutée dans Vercel.");
  return createHash("sha256").update("donnees-privees:" + base).digest();
}

function chiffrer(objet) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cle(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(objet), "utf8"), c.final()]);
  return JSON.stringify({ chiffre: "aes-256-gcm", iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") });
}

function dechiffrer(texte) {
  const e = JSON.parse(texte);
  const d = createDecipheriv("aes-256-gcm", cle(), Buffer.from(e.iv, "base64"));
  d.setAuthTag(Buffer.from(e.tag, "base64"));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(e.data, "base64")), d.final()]).toString("utf8"));
}

const chemin = nom => `prive/${nom}.json`;

export async function lireCoffre(nom) {
  const f = await lireFichier(chemin(nom), BRANCHE_PRIVEE);
  return f ? dechiffrer(f.texte) : null;
}

// Lit, modifie (fonction modif) puis réécrit ; recommence si quelqu'un a écrit entre-temps
export async function modifierCoffre(nom, modif, message) {
  for (let essai = 0; essai < 4; essai++) {
    const f = await lireFichier(chemin(nom), BRANCHE_PRIVEE);
    const nouveau = modif(f ? dechiffrer(f.texte) : null);
    try {
      await ecrireFichier(chemin(nom), Buffer.from(chiffrer(nouveau)).toString("base64"), message, { branche: BRANCHE_PRIVEE, sha: f?.sha ?? null });
      return nouveau;
    } catch (err) {
      if (!err.conflit) throw err;
    }
  }
  throw new Error("Enregistrement en conflit, réessayez dans un instant.");
}
