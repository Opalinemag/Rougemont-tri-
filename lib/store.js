// Stockage des données modifiables (contenu du site, photos ajoutées dans l'admin).
// En ligne (Vercel) : Vercel Blob en accès PRIVÉ. La connexion se fait soit par le
// mode automatique de Vercel (BLOB_STORE_ID + jeton OIDC), soit par la clé
// BLOB_READ_WRITE_TOKEN. Les fichiers privés ne sont pas accessibles directement :
// le site les relit lui-même, et les photos sont servies par /api/media.
// En local : simples fichiers dans le dossier "uploads".
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const ACCES = "private";
const blobConfigure = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const surVercel = () => !!process.env.VERCEL;
const LOCAL_DIR = path.join(process.cwd(), "uploads");
const prefixe = nom => `donnees/${nom}-`;

function useBlob() {
  if (blobConfigure()) return true;
  if (surVercel()) {
    throw new Error("Le stockage Vercel Blob n'est pas relié au projet (Stockage → Blob → Connecter, puis Redéployer).");
  }
  return false;
}

const blob = () => import("@vercel/blob");

// Chaque fichier JSON a une adresse fixe (donnees/<nom>.json) : une lecture = une seule
// opération simple. L'ancienne méthode listait les versions à chaque lecture (opération
// « avancée ») et a épuisé le quota gratuit de Vercel Blob en novembre 2026.
const fixe = nom => `donnees/${nom}.json`;
const lireBlob = async (get, chemin) => {
  const res = await get(chemin, { access: ACCES, useCache: false }).catch(() => null);
  if (!res || res.statusCode !== 200 || !res.stream) return null;
  return JSON.parse(await new Response(res.stream).text());
};

export async function readJson(nom) {
  if (useBlob()) {
    const { list, get } = await blob();
    const data = await lireBlob(get, fixe(nom));
    if (data) return data;
    // ancien format (versions datées) : lu une seule fois, puis recopié à l'adresse fixe
    const { blobs } = await list({ prefix: prefixe(nom) });
    if (!blobs.length) return null;
    const latest = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0];
    const ancien = await lireBlob(get, latest.pathname);
    if (ancien) await writeJson(nom, ancien);
    return ancien;
  }
  try {
    return JSON.parse(await fs.readFile(path.join(LOCAL_DIR, nom + ".json"), "utf8"));
  } catch {
    return null;
  }
}

export async function writeJson(nom, data) {
  const json = JSON.stringify(data);
  if (useBlob()) {
    const { put } = await blob();
    await put(fixe(nom), json, { access: ACCES, contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, nom + ".json"), json);
}

export const readContent = () => readJson("site");
export const writeContent = content => writeJson("site", content);

// Enregistre une photo et renvoie l'adresse à utiliser sur le site
export async function saveImage(buffer, contentType) {
  const ext = contentType === "image/png" ? "png" : "jpg";
  const name = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  if (useBlob()) {
    const { put } = await blob();
    const res = await put("photos/" + name, buffer, { access: ACCES, contentType, addRandomSuffix: false });
    return "/api/media?p=" + encodeURIComponent(res.pathname);
  }
  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, name), buffer);
  return "/uploads/" + name;
}

// Relit une photo (utilisé par /api/media)
export async function readImage(pathname) {
  if (useBlob()) {
    const { get } = await blob();
    const res = await get(pathname, { access: ACCES });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return { buffer: Buffer.from(await new Response(res.stream).arrayBuffer()), contentType: res.blob.contentType || "image/jpeg" };
  }
  try {
    const name = path.basename(pathname);
    const buffer = await fs.readFile(path.join(LOCAL_DIR, name));
    return { buffer, contentType: name.endsWith(".png") ? "image/png" : "image/jpeg" };
  } catch {
    return null;
  }
}
