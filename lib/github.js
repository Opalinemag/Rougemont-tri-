// Enregistrement dans le dépôt GitHub du site.
// - Branche principale (main) : contenu et photos du site pilote. Chaque enregistrement est
//   un commit, que Vercel met en ligne tout seul (environ une minute).
// - Branche « donnees-privees » : demandes de contact et réglages, chiffrés (voir coffre.js).
//   Vercel ne publie pas cette branche (vercel.json).
// Il faut la clé GITHUB_TOKEN dans Vercel (projet rougemont-triathlon, Production).
// En local (sans clé), les fichiers sont écrits sur le disque : dans le dossier du site pour
// la branche principale, dans « uploads » (non versionné) pour la branche privée.
import { promises as fs } from "node:fs";
import path from "node:path";

const DEPOT = process.env.GITHUB_REPO || "Opalinemag/Rougemont-tri-";
export const BRANCHE = process.env.GITHUB_BRANCH || "main";
export const BRANCHE_PRIVEE = "donnees-privees";

export const githubConfigure = () => !!process.env.GITHUB_TOKEN;

const api = (chemin, options = {}) =>
  fetch(`https://api.github.com/repos/${DEPOT}/${chemin}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "rougemont-triathlon-site",
    },
  });
const contenus = chemin => "contents/" + chemin.split("/").map(encodeURIComponent).join("/");

const fichierLocal = (chemin, branche) =>
  path.join(process.cwd(), branche === BRANCHE ? "" : "uploads", chemin);

function sansCle() {
  if (process.env.VERCEL) throw new Error("Enregistrement impossible : la clé GITHUB_TOKEN n'est pas encore ajoutée dans Vercel.");
}

// La branche privée est créée au premier enregistrement, à partir de la branche principale
async function verifierBranche(branche) {
  if (branche === BRANCHE) return;
  if ((await api(`git/ref/heads/${branche}`)).ok) return;
  const base = await (await api(`git/ref/heads/${BRANCHE}`)).json();
  const res = await api("git/refs", { method: "POST", body: JSON.stringify({ ref: `refs/heads/${branche}`, sha: base.object.sha }) });
  if (!res.ok && res.status !== 422) throw new Error("GitHub : création de la branche impossible (" + res.status + ")");
}

// Lit un fichier : { texte, sha } ou null s'il n'existe pas
export async function lireFichier(chemin, branche = BRANCHE) {
  if (!githubConfigure()) {
    sansCle();
    try { return { texte: await fs.readFile(fichierLocal(chemin, branche), "utf8"), sha: null }; } catch { return null; }
  }
  const res = await api(`${contenus(chemin)}?ref=${branche}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("GitHub : lecture impossible (" + res.status + ")");
  const j = await res.json();
  // au-delà de 1 Mo, GitHub ne renvoie pas le contenu : on passe par le fichier brut
  const texte = j.content
    ? Buffer.from(j.content, "base64").toString("utf8")
    : await (await api(`git/blobs/${j.sha}`)).json().then(b => Buffer.from(b.content, "base64").toString("utf8"));
  return { texte, sha: j.sha };
}

// Écrit (ou remplace) un fichier ; contenu en base64.
// sha : version lue juste avant (null = « peu importe ») ; en cas de conflit, erreur CONFLIT.
export async function ecrireFichier(chemin, base64, message, { branche = BRANCHE, sha } = {}) {
  if (!githubConfigure()) {
    sansCle();
    const fichier = fichierLocal(chemin, branche);
    await fs.mkdir(path.dirname(fichier), { recursive: true });
    await fs.writeFile(fichier, Buffer.from(base64, "base64"));
    return;
  }
  await verifierBranche(branche);
  for (let essai = 0; essai < 3; essai++) {
    let version = sha;
    if (version === undefined) {
      const lu = await api(`${contenus(chemin)}?ref=${branche}`);
      version = lu.ok ? (await lu.json()).sha : undefined;
    }
    const res = await api(contenus(chemin), { method: "PUT", body: JSON.stringify({ message, content: base64, branch: branche, ...(version ? { sha: version } : {}) }) });
    if (res.ok) return;
    if (res.status === 409 || res.status === 422) {
      if (sha !== undefined) throw Object.assign(new Error("CONFLIT"), { conflit: true }); // l'appelant relit et recommence
      continue; // modifié entre-temps : on relit et on réessaie
    }
    const j = await res.json().catch(() => ({}));
    throw new Error("GitHub : " + (j.message || "erreur " + res.status));
  }
  throw new Error("GitHub : enregistrement en conflit, réessayez dans un instant.");
}
