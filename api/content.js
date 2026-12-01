// POST : enregistrement depuis le site pilote (connexion obligatoire).
// Le contenu est écrit dans le dépôt GitHub (donnees/contenu.json) ; le site le lit
// comme un simple fichier, sans passer par le serveur ni par le stockage Vercel.
import { ecrireFichier } from "../lib/github.js";
import { isAuthorized } from "../lib/auth.js";

const asArray = v => (Array.isArray(v) ? v : []);
const texte = v => String(v ?? "").slice(0, 2000);
// Champs du club modifiables depuis l'espace de gestion
const CHAMPS_CLUB = ["telephone", "email", "ville", "adresse", "facebook", "instagram", "lienLicenceFFTRI", "lienPassClub"];

export default async function handler(req, res) {
  try {
    if (req.method === "POST") {
      if (!(await isAuthorized(req))) return res.status(401).json({ error: "Session expirée, reconnectez-vous." });
      const b = req.body || {};
      const content = {
        actualites: asArray(b.actualites),
        albums: asArray(b.albums),
        entrainements: asArray(b.entrainements),
        info: String(b.info || ""),
        sponsors: asArray(b.sponsors),
        maillot: { image: String(b.maillot?.image || ""), texte: String(b.maillot?.texte || "") },
        club: Object.fromEntries(CHAMPS_CLUB.map(k => [k, texte(b.club?.[k])])),
        notes: { meteo: texte(b.notes?.meteo), adultes: texte(b.notes?.adultes) },
        bureau: asArray(b.bureau).map(p => ({ nom: texte(p?.nom), role: texte(p?.role), telephone: texte(p?.telephone), photo: texte(p?.photo) })).filter(p => p.nom),
        modifie: new Date().toISOString(),
      };
      const json = JSON.stringify(content, null, 1);
      await ecrireFichier("donnees/contenu.json", Buffer.from(json).toString("base64"), "Site pilote : mise à jour du contenu");
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: "Méthode non autorisée" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur du serveur : " + err.message });
  }
}
