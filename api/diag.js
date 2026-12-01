// Diagnostic : uniquement des oui/non, aucun secret.
// githubCle : la clé GITHUB_TOKEN est présente dans Vercel
// githubEcriture : cette clé a bien le droit d'écrire dans le dépôt du site
const DEPOT = process.env.GITHUB_REPO || "Opalinemag/Rougemont-tri-";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  let githubEcriture = false;
  if (process.env.GITHUB_TOKEN) {
    try {
      const r = await fetch(`https://api.github.com/repos/${DEPOT}`, {
        headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "rougemont-triathlon-site" },
      });
      githubEcriture = r.ok && !!(await r.json()).permissions?.push;
    } catch { githubEcriture = false; }
  }
  res.status(200).json({
    githubCle: !!process.env.GITHUB_TOKEN,
    githubEcriture,
    stockageRelie: !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN),
  });
}
