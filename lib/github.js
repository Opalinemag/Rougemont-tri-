// Enregistrement du contenu du site pilote dans le dépôt GitHub du site.
// Chaque enregistrement est un commit : Vercel met le site à jour tout seul (environ une minute).
// Il faut la clé GITHUB_TOKEN dans Vercel (projet rougemont-triathlon, Production).
// En local (sans clé), les fichiers sont simplement écrits dans le dossier du site.
import { promises as fs } from "node:fs";
import path from "node:path";

const DEPOT = process.env.GITHUB_REPO || "Opalinemag/Rougemont-tri-";
const BRANCHE = process.env.GITHUB_BRANCH || "main";

export const githubConfigure = () => !!process.env.GITHUB_TOKEN;

const appel = (chemin, options = {}) =>
  fetch(`https://api.github.com/repos/${DEPOT}/contents/${chemin.split("/").map(encodeURIComponent).join("/")}${options.method ? "" : "?ref=" + BRANCHE}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "rougemont-triathlon-site",
    },
  });

// Écrit (ou remplace) un fichier du dépôt ; contenu en base64
export async function ecrireFichier(chemin, base64, message) {
  if (!githubConfigure()) {
    if (process.env.VERCEL) throw new Error("Enregistrement impossible : la clé GITHUB_TOKEN n'est pas encore ajoutée dans Vercel.");
    const fichier = path.join(process.cwd(), chemin);
    await fs.mkdir(path.dirname(fichier), { recursive: true });
    await fs.writeFile(fichier, Buffer.from(base64, "base64"));
    return;
  }
  for (let essai = 0; essai < 3; essai++) {
    const lu = await appel(chemin);
    const sha = lu.ok ? (await lu.json()).sha : undefined;
    const res = await appel(chemin, { method: "PUT", body: JSON.stringify({ message, content: base64, branch: BRANCHE, ...(sha ? { sha } : {}) }) });
    if (res.ok) return;
    if (res.status === 409 || res.status === 422) continue; // modifié entre-temps : on relit et on réessaie
    const j = await res.json().catch(() => ({}));
    throw new Error("GitHub : " + (j.message || "erreur " + res.status));
  }
  throw new Error("GitHub : enregistrement en conflit, réessayez dans un instant.");
}
