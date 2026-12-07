/* Espace administrateur – Rougemont Triathlon */

// L'ancienne adresse rougemont-tri.vercel.app renvoie vers le site officiel
if (location.hostname === "rougemont-tri.vercel.app") {
  location.replace("https://rougemont-triathlon.vercel.app" + location.pathname + location.search + location.hash);
}

// Adresse officielle du club. Tant que le nom de domaine n'est pas réglé chez OVH, rien ne
// change. Dès que www.rougemont-triathlon.fr sert le site (on le vérifie en y chargeant le
// logo du club, 600 × 496 px), l'adresse en vercel.app y renvoie automatiquement.
const ADRESSE_OFFICIELLE = "https://www.rougemont-triathlon.fr";
if (location.hostname === "rougemont-triathlon.vercel.app") {
  const essai = new Image();
  essai.onload = () => {
    if (essai.naturalWidth === 600 && essai.naturalHeight === 496) {
      location.replace(ADRESSE_OFFICIELLE + location.pathname + location.search + location.hash);
    }
  };
  essai.src = ADRESSE_OFFICIELLE + "/images/logo.png?v=" + Math.floor(Date.now() / 3600000);
}

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

let token = sessionStorage.getItem("rt-admin") || "";
let content = null;

/* ---------- Outils ---------- */
// Photos envoyées pendant cette visite : affichées depuis l'ordinateur en attendant la mise en ligne
const apercus = {};
const vue = url => apercus[url] || url;
let toastTimer;
function toast(msg, error = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast" + (error ? " is-error" : "");
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), error ? 6000 : 2500);
}

async function api(path, body) {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/api/login" && path !== "/api/lien") { logout(); throw new Error(json.error || "Session expirée"); }
  if (!res.ok) throw new Error(json.error || "Erreur " + res.status);
  return json;
}

// Les enregistrements partent dans GitHub : le site public est à jour environ une minute après
async function save(msg = "Enregistré") {
  msg += " — visible sur le site dans 1 à 2 minutes";
  try {
    await api("/api/content", content);
    toast(msg);
    return true;
  } catch (e) {
    toast("Échec de l'enregistrement : " + e.message, true);
    return false;
  }
}

// Réduit la photo dans le navigateur (max 1600 px) puis l'envoie
async function uploadImage(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", 0.82));
  const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
  const { url } = await api("/api/upload", { data, type: "image/jpeg" });
  apercus[url] = URL.createObjectURL(blob); // la photo n'est en ligne qu'après la mise à jour du site
  return url;
}

/* ---------- Connexion ---------- */
// Accès uniquement par le lien privé (admin.html#cle=...), sans mot de passe.
// La clé du lien est toujours prioritaire sur une ancienne session.
function message(texte, erreur = false) {
  const m = $("#login-error");
  m.textContent = texte;
  m.classList.toggle("is-info", !erreur);
  m.hidden = false;
}

async function connexionParLien() {
  const cle = new URLSearchParams(location.hash.slice(1)).get("cle");
  if (!cle) {
    if (token) return start();
    return message("Cet espace s'ouvre uniquement avec le lien privé transmis au bureau du club.", true);
  }
  message("Connexion en cours…");
  try {
    const { token: t } = await api("/api/lien", { cle });
    token = t;
    sessionStorage.setItem("rt-admin", t);
    $("#login-error").hidden = true;
    await start();
  } catch (ex) {
    token = "";
    sessionStorage.removeItem("rt-admin");
    message(ex.message, true);
  }
}
// lien collé alors que la page était déjà ouverte : la page ne se recharge pas
window.addEventListener("hashchange", connexionParLien);

function logout() {
  token = "";
  sessionStorage.removeItem("rt-admin");
  $("#app").hidden = true;
  $("#login").hidden = false;
}
$("#logout").addEventListener("click", logout);

async function start() {
  let saved = {};
  try {
    const res = await fetch("donnees/contenu.json?t=" + Date.now(), { cache: "no-store" });
    if (res.ok) saved = await res.json();
  } catch (e) { toast("Impossible de lire le contenu : " + e.message, true); }
  // Premier lancement : on part du contenu d'origine du site
  content = {
    actualites: saved.actualites || (typeof ACTUALITES !== "undefined" ? structuredClone(ACTUALITES) : []),
    albums: saved.albums || (typeof ALBUMS !== "undefined" ? structuredClone(ALBUMS) : []),
    entrainements: saved.entrainements || (typeof ENTRAINEMENTS !== "undefined" ? structuredClone(ENTRAINEMENTS) : []),
    info: saved.info ?? (typeof INFO_DU_MOMENT !== "undefined" ? INFO_DU_MOMENT : ""),
    sponsors: saved.sponsors || (typeof SPONSORS !== "undefined" ? structuredClone(SPONSORS) : []),
    maillot: saved.maillot || (typeof MAILLOT !== "undefined" ? structuredClone(MAILLOT) : { image: "", texte: "" }),
    club: { ...(typeof CLUB !== "undefined" ? CLUB : {}), ...(saved.club || {}) },
    notes: saved.notes || {
      meteo: typeof NOTE_MAUVAIS_TEMPS !== "undefined" ? NOTE_MAUVAIS_TEMPS : "",
      adultes: typeof NOTE_ADULTES !== "undefined" ? NOTE_ADULTES : "",
    },
    bureau: saved.bureau || (typeof BUREAU !== "undefined" ? structuredClone(BUREAU) : []),
  };
  $("#login").hidden = true;
  $("#app").hidden = false;
  renderNews();
  renderAlbums();
  renderPlanning();
  renderSponsorsAdmin();
  renderMaillot();
  renderClub();
  chargerDemandes();
}

/* ---------- Onglets ---------- */
document.querySelectorAll(".adm-tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".adm-tabs button").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll("[data-panel]").forEach(p => (p.hidden = p.dataset.panel !== b.dataset.tab));
}));

/* ---------- Actualités ---------- */
const newsForm = $("#news-form");
let editing = -1;      // index de l'actu modifiée (-1 = nouvelle)
let newsImage = "";    // adresse de la photo choisie

function setNewsImage(url) {
  newsImage = url || "";
  const img = $("#news-img-preview");
  img.hidden = !newsImage;
  if (newsImage) img.src = vue(newsImage);
  $("#news-img-remove").hidden = !newsImage;
}

function openNewsForm(i = -1) {
  editing = i;
  const a = i >= 0 ? content.actualites[i] : { date: new Date().toISOString().slice(0, 10), categorie: "Vie du club" };
  $("#news-form-title").textContent = i >= 0 ? "Modifier l'actualité" : "Nouvelle actualité";
  newsForm.titre.value = a.titre || "";
  newsForm.date.value = a.date || "";
  newsForm.categorie.value = a.categorie || "";
  newsForm.resume.value = a.resume || "";
  newsForm.texte.value = (a.texte || []).join("\n\n");
  setNewsImage(a.image);
  newsForm.hidden = false;
  newsForm.scrollIntoView({ behavior: "smooth", block: "start" });
}
const closeNewsForm = () => { newsForm.hidden = true; newsForm.reset(); };

$("#news-new").addEventListener("click", () => openNewsForm());
$("#news-cancel").addEventListener("click", closeNewsForm);
$("#news-img-remove").addEventListener("click", () => setNewsImage(""));
$("#news-img").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  toast("Envoi de la photo…");
  try { setNewsImage(await uploadImage(file)); toast("Photo ajoutée"); }
  catch (ex) { toast("Échec de l'envoi : " + ex.message, true); }
  e.target.value = "";
});

newsForm.addEventListener("submit", async e => {
  e.preventDefault();
  const a = {
    date: newsForm.date.value,
    titre: newsForm.titre.value.trim(),
    categorie: newsForm.categorie.value.trim() || "Vie du club",
    image: newsImage,
    resume: newsForm.resume.value.trim(),
    texte: newsForm.texte.value.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean),
  };
  if (!a.texte.length) a.texte = [a.resume];
  if (editing >= 0) content.actualites[editing] = a; else content.actualites.unshift(a);
  if (await save(editing >= 0 ? "Actualité modifiée" : "Actualité publiée")) { closeNewsForm(); renderNews(); }
});

function renderNews() {
  const list = $("#news-admin-list");
  const sorted = content.actualites.map((a, i) => ({ a, i })).sort((x, y) => (y.a.date || "").localeCompare(x.a.date || ""));
  list.innerHTML = sorted.length ? sorted.map(({ a, i }) => `
    <div class="item">
      ${a.image ? `<img src="${esc(vue(a.image))}" alt="">` : '<span class="noimg"></span>'}
      <div><h4>${esc(a.titre)}</h4><small>${esc(a.categorie)} · ${esc(a.date)}</small></div>
      <div class="item__actions">
        <button class="btn btn--outline btn--xs" data-edit="${i}">Modifier</button>
        <button class="btn btn--danger btn--xs" data-del="${i}">Supprimer</button>
      </div>
    </div>`).join("") : '<p class="adm-card">Aucune actualité pour le moment.</p>';
}
$("#news-admin-list").addEventListener("click", async e => {
  const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
  if (ed) openNewsForm(+ed.dataset.edit);
  if (del) {
    const a = content.actualites[+del.dataset.del];
    if (!confirm(`Supprimer l'actualité « ${a.titre} » ?`)) return;
    content.actualites.splice(+del.dataset.del, 1);
    await save("Actualité supprimée");
    renderNews();
  }
});

/* ---------- Photos ---------- */
const albumForm = $("#album-form");
$("#album-new").addEventListener("click", () => { albumForm.hidden = false; albumForm.titre.focus(); });
$("#album-cancel").addEventListener("click", () => { albumForm.hidden = true; albumForm.reset(); });
albumForm.addEventListener("submit", async e => {
  e.preventDefault();
  content.albums.unshift({ titre: albumForm.titre.value.trim(), date: albumForm.date.value.trim(), photos: [] });
  albumForm.hidden = true;
  albumForm.reset();
  await save("Album créé, ajoutez maintenant vos photos");
  renderAlbums();
});

function renderAlbums() {
  $("#albums-admin").innerHTML = content.albums.length ? content.albums.map((al, ai) => `
    <div class="album-adm" data-album="${ai}">
      <div class="album-adm__head">
        <div><h3>${esc(al.titre)}</h3><span>${esc(al.date)} · ${al.photos.length} photo(s)</span></div>
        <div class="item__actions">
          <label class="btn btn--red btn--xs file-btn">+ Ajouter des photos<input type="file" accept="image/*" multiple data-add="${ai}"></label>
          <button class="btn btn--danger btn--xs" data-del-album="${ai}">Supprimer l'album</button>
        </div>
      </div>
      <div class="thumbs">
        ${al.photos.map((p, pi) => `
          <div class="thumb">
            <img src="${esc(vue(p.src))}" alt="" loading="lazy">
            <input value="${esc(p.legende)}" placeholder="Légende" data-legende="${ai}:${pi}">
            <button data-del-photo="${ai}:${pi}">Supprimer</button>
          </div>`).join("")}
      </div>
    </div>`).join("") : '<p class="adm-card">Aucun album. Créez-en un pour ajouter des photos.</p>';
}

$("#albums-admin").addEventListener("change", async e => {
  if (e.target.dataset.add !== undefined) {
    const ai = +e.target.dataset.add;
    const files = [...e.target.files];
    const grid = $(`[data-album="${ai}"] .thumbs`);
    let ok = 0;
    for (const file of files) {
      const ph = document.createElement("div");
      ph.className = "thumb thumb--loading";
      ph.textContent = "Envoi…";
      grid.appendChild(ph);
      try {
        const url = await uploadImage(file);
        content.albums[ai].photos.push({ src: url, legende: "" });
        ok++;
      } catch (ex) {
        toast(`Échec pour ${file.name} : ${ex.message}`, true);
      }
    }
    if (ok) await save(`${ok} photo(s) ajoutée(s)`);
    renderAlbums();
  }
  if (e.target.dataset.legende !== undefined) {
    const [ai, pi] = e.target.dataset.legende.split(":").map(Number);
    content.albums[ai].photos[pi].legende = e.target.value.trim();
    await save("Légende enregistrée");
  }
});

$("#albums-admin").addEventListener("click", async e => {
  const dp = e.target.closest("[data-del-photo]"), da = e.target.closest("[data-del-album]");
  if (dp) {
    const [ai, pi] = dp.dataset.delPhoto.split(":").map(Number);
    if (!confirm("Retirer cette photo du site ?")) return;
    content.albums[ai].photos.splice(pi, 1);
    await save("Photo retirée");
    renderAlbums();
  }
  if (da) {
    const al = content.albums[+da.dataset.delAlbum];
    if (!confirm(`Supprimer l'album « ${al.titre} » et ses ${al.photos.length} photo(s) du site ?`)) return;
    content.albums.splice(+da.dataset.delAlbum, 1);
    await save("Album supprimé");
    renderAlbums();
  }
});

/* ---------- Planning ---------- */
function rowHtml(s = {}) {
  return `<tr>
    <td><select data-f="jour">${JOURS.map(j => `<option${j === s.jour ? " selected" : ""}>${j}</option>`).join("")}</select></td>
    <td><input data-f="debut" value="${esc(s.debut)}" placeholder="14h00"></td>
    <td><input data-f="fin" value="${esc(s.fin)}" placeholder="15h30"></td>
    <td><input data-f="groupe" value="${esc(s.groupe)}" placeholder="Enfants 5 – 10 ans"></td>
    <td><input data-f="activite" value="${esc(s.activite)}" placeholder="Vélo & course"></td>
    <td><input data-f="lieu" value="${esc(s.lieu)}" placeholder="Place de la Mairie"></td>
    <td><input data-f="note" value="${esc(s.note)}" placeholder="Casque obligatoire"></td>
    <td style="text-align:center"><input type="checkbox" data-f="annule"${s.annule === true || s.annule === "true" ? " checked" : ""}></td>
    <td><button class="btn btn--danger btn--xs" data-row-del type="button">×</button></td>
  </tr>`;
}
function renderPlanning() {
  $("#info-input").value = content.info || "";
  $("#note-meteo").value = content.notes.meteo || "";
  $("#note-adultes").value = content.notes.adultes || "";
  $("#planning-rows").innerHTML = content.entrainements.map(rowHtml).join("");
}
$("#row-add").addEventListener("click", () => $("#planning-rows").insertAdjacentHTML("beforeend", rowHtml({ jour: "Mercredi" })));
$("#planning-rows").addEventListener("click", e => { if (e.target.closest("[data-row-del]")) e.target.closest("tr").remove(); });
$("#planning-save").addEventListener("click", async () => {
  content.info = $("#info-input").value.trim();
  content.notes = { meteo: $("#note-meteo").value.trim(), adultes: $("#note-adultes").value.trim() };
  content.entrainements = [...document.querySelectorAll("#planning-rows tr")].map(tr => {
    const o = {};
    tr.querySelectorAll("[data-f]").forEach(el => (o[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value.trim()));
    return o;
  }).filter(s => s.debut || s.groupe);
  await save("Planning enregistré");
  renderPlanning();
});

/* ---------- Sponsors ---------- */
const sponsorForm = $("#sponsor-form");
let sponsorEditing = -1, sponsorLogo = "";

function setSponsorLogo(url) {
  sponsorLogo = url || "";
  const img = $("#sponsor-logo-preview");
  img.hidden = !sponsorLogo;
  if (sponsorLogo) img.src = vue(sponsorLogo);
  $("#sponsor-logo-remove").hidden = !sponsorLogo;
}
function openSponsorForm(i = -1) {
  sponsorEditing = i;
  const s = i >= 0 ? content.sponsors[i] : {};
  $("#sponsor-form-title").textContent = i >= 0 ? "Modifier le sponsor" : "Nouveau sponsor";
  ["nom", "activite", "description", "site"].forEach(k => (sponsorForm[k].value = s[k] || ""));
  setSponsorLogo(s.logo);
  sponsorForm.hidden = false;
  sponsorForm.scrollIntoView({ behavior: "smooth", block: "start" });
}
const closeSponsorForm = () => { sponsorForm.hidden = true; sponsorForm.reset(); };
$("#sponsor-new").addEventListener("click", () => openSponsorForm());
$("#sponsor-cancel").addEventListener("click", closeSponsorForm);
$("#sponsor-logo-remove").addEventListener("click", () => setSponsorLogo(""));

// Les logos sont souvent en PNG transparent : on garde le PNG
async function uploadLogo(file) {
  if (file.type !== "image/png") return uploadImage(file);
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const data = c.toDataURL("image/png").split(",")[1];
  return (await api("/api/upload", { data, type: "image/png" })).url;
}
$("#sponsor-logo").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  toast("Envoi du logo…");
  try { setSponsorLogo(await uploadLogo(file)); toast("Logo ajouté"); }
  catch (ex) { toast("Échec de l'envoi : " + ex.message, true); }
  e.target.value = "";
});
sponsorForm.addEventListener("submit", async e => {
  e.preventDefault();
  const s = {
    nom: sponsorForm.nom.value.trim(),
    activite: sponsorForm.activite.value.trim(),
    description: sponsorForm.description.value.trim(),
    site: sponsorForm.site.value.trim(),
    logo: sponsorLogo,
  };
  if (sponsorEditing >= 0) content.sponsors[sponsorEditing] = s; else content.sponsors.push(s);
  if (await save(sponsorEditing >= 0 ? "Sponsor modifié" : "Sponsor ajouté")) { closeSponsorForm(); renderSponsorsAdmin(); }
});
function renderSponsorsAdmin() {
  $("#sponsors-admin").innerHTML = content.sponsors.length ? content.sponsors.map((s, i) => `
    <div class="item">
      ${s.logo ? `<img src="${esc(vue(s.logo))}" alt="" class="contain">` : '<span class="noimg"></span>'}
      <div><h4>${esc(s.nom)}</h4><small>${esc(s.activite)}</small></div>
      <div class="item__actions">
        <button class="btn btn--outline btn--xs" data-sp-edit="${i}">Modifier</button>
        <button class="btn btn--danger btn--xs" data-sp-del="${i}">Supprimer</button>
      </div>
    </div>`).join("") : "<p class=\"adm-card\">Aucun sponsor pour le moment. En attendant, le bandeau de l'accueil fait défiler le logo du club.</p>";
}
$("#sponsors-admin").addEventListener("click", async e => {
  const ed = e.target.closest("[data-sp-edit]"), del = e.target.closest("[data-sp-del]");
  if (ed) openSponsorForm(+ed.dataset.spEdit);
  if (del) {
    const s = content.sponsors[+del.dataset.spDel];
    if (!confirm(`Supprimer le sponsor « ${s.nom} » ?`)) return;
    content.sponsors.splice(+del.dataset.spDel, 1);
    await save("Sponsor supprimé");
    renderSponsorsAdmin();
  }
});

/* Maillot */
function setMaillot(url) {
  content.maillot.image = url || "";
  const img = $("#maillot-preview");
  img.hidden = !url;
  if (url) img.src = vue(url);
  $("#maillot-remove").hidden = !url;
}
function renderMaillot() {
  setMaillot(content.maillot.image);
  $("#maillot-texte").value = content.maillot.texte || "";
}
$("#maillot-img").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  toast("Envoi de la photo…");
  try { setMaillot(await uploadImage(file)); toast("Photo prête, cliquez sur « Enregistrer le maillot »"); }
  catch (ex) { toast("Échec de l'envoi : " + ex.message, true); }
  e.target.value = "";
});
$("#maillot-remove").addEventListener("click", () => setMaillot(""));
$("#maillot-save").addEventListener("click", async () => {
  content.maillot.texte = $("#maillot-texte").value.trim();
  await save("Maillot enregistré");
});

/* ---------- Club : coordonnées, liens, bureau ---------- */
const membreHtml = (p = {}) => `
  <tr>
    <td class="membre-photo">
      <input type="hidden" data-b="photo" value="${esc(p.photo)}">
      <img src="${esc(vue(p.photo))}" alt=""${p.photo ? "" : " hidden"}>
      <label class="btn btn--outline btn--xs file-btn">${p.photo ? "Changer" : "Ajouter"}<input type="file" accept="image/*" data-photo-membre></label>
    </td>
    <td><input data-b="nom" value="${esc(p.nom)}" placeholder="Prénom Nom"></td>
    <td><input data-b="role" value="${esc(p.role)}" placeholder="Ex : Trésorière"></td>
    <td><input data-b="telephone" value="${esc(p.telephone)}" placeholder="06 00 00 00 00"></td>
    <td><button class="btn btn--danger btn--xs" data-row-del type="button">×</button></td>
  </tr>`;
function renderClub() {
  document.querySelectorAll("[data-club-f]").forEach(el => (el.value = content.club[el.dataset.clubF] || ""));
  $("#bureau-rows").innerHTML = content.bureau.map(membreHtml).join("");
}
$("#bureau-add").addEventListener("click", () => $("#bureau-rows").insertAdjacentHTML("beforeend", membreHtml()));
$("#bureau-rows").addEventListener("click", e => { if (e.target.closest("[data-row-del]")) e.target.closest("tr").remove(); });
// Photo d'un dirigeant : envoyée tout de suite, enregistrée avec « Enregistrer »
$("#bureau-rows").addEventListener("change", async e => {
  const input = e.target.closest("[data-photo-membre]");
  if (!input || !input.files[0]) return;
  const td = input.closest("td");
  toast("Envoi de la photo…");
  try {
    const url = await uploadImage(input.files[0]);
    $("[data-b=photo]", td).value = url;
    const img = $("img", td);
    img.src = vue(url);
    img.hidden = false;
    toast("Photo prête, cliquez sur « Enregistrer »");
  } catch (ex) { toast("Échec de l'envoi : " + ex.message, true); }
  input.value = "";
});
$("#club-save").addEventListener("click", async () => {
  document.querySelectorAll("[data-club-f]").forEach(el => (content.club[el.dataset.clubF] = el.value.trim()));
  content.bureau = [...document.querySelectorAll("#bureau-rows tr")].map(tr => {
    const o = {};
    tr.querySelectorAll("[data-b]").forEach(el => (o[el.dataset.b] = el.value.trim()));
    return o;
  }).filter(p => p.nom);
  await save("Infos du club enregistrées");
  renderClub();
});

/* ---------- Demandes (formulaire de la page Contact) ---------- */
let demandes = [];
const dateHeure = iso => new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const telLien = t => "tel:" + String(t).replace(/[^\d+]/g, "");

async function chargerDemandes() {
  try {
    const r = await api("/api/demande");
    demandes = r.demandes || [];
    $("#notif-email").textContent = r.email;
    $("#notif-etat").innerHTML = r.notification
      ? `<strong style="color:#1a7f37">Notification activée :</strong> chaque nouvelle demande est envoyée à ${esc(r.email)}.`
      : `<strong style="color:#c0392b">Notification non activée.</strong> Les demandes arrivent ici ; pour les recevoir aussi par mail, suivez ces 3 étapes.`;
    renderDemandes();
  } catch (e) { toast("Impossible de lire les demandes : " + e.message, true); }
}
function renderDemandes() {
  const nonLues = demandes.filter(d => !d.lu).length;
  const badge = $("#demandes-badge");
  badge.hidden = !nonLues;
  badge.textContent = nonLues;
  $("#demandes-list").innerHTML = demandes.length ? demandes.map(d => `
    <article class="adm-card demande${d.lu ? " is-lu" : ""}" data-id="${esc(d.id)}">
      <div class="demande__tete">
        <div><strong>${esc(d.nom)}</strong> · ${esc(d.objet)}${d.lu ? "" : ' <span class="badge">Nouvelle</span>'}<br><small>${esc(dateHeure(d.date))}</small></div>
        <div class="demande__actions">
          <button class="btn btn--outline btn--xs" data-lu type="button">${d.lu ? "Marquer non traitée" : "Marquer traitée"}</button>
          <button class="btn btn--danger btn--xs" data-suppr type="button">Supprimer</button>
        </div>
      </div>
      <ul class="demande__infos">
        ${d.age ? `<li><span>Âge</span>${esc(d.age)}</li>` : ""}
        ${d.telephone ? `<li><span>Téléphone</span><a href="${telLien(d.telephone)}">${esc(d.telephone)}</a></li>` : ""}
        ${d.email ? `<li><span>E-mail</span><a href="mailto:${esc(d.email)}?subject=${encodeURIComponent("Rougemont Triathlon – votre demande")}">${esc(d.email)}</a></li>` : ""}
        ${d.rappel ? `<li><span>Recontacter</span>${esc(d.rappel)}</li>` : ""}
      </ul>
      ${d.message ? `<p class="demande__message">${esc(d.message)}</p>` : ""}
    </article>`).join("") : `<p class="empty">Aucune demande pour le moment.</p>`;
}
$("#demandes-refresh").addEventListener("click", chargerDemandes);
$("#demandes-list").addEventListener("click", async e => {
  const carte = e.target.closest("[data-id]");
  if (!carte) return;
  const d = demandes.find(x => x.id === carte.dataset.id);
  try {
    if (e.target.closest("[data-lu]")) {
      await api("/api/demande", { action: "lu", id: d.id, lu: !d.lu });
      d.lu = !d.lu;
    } else if (e.target.closest("[data-suppr]")) {
      if (!confirm(`Supprimer la demande de ${d.nom} ?`)) return;
      await api("/api/demande", { action: "supprimer", id: d.id });
      demandes = demandes.filter(x => x !== d);
    } else return;
    renderDemandes();
  } catch (ex) { toast("Échec : " + ex.message, true); }
});
$("#notif-save").addEventListener("click", async () => {
  try {
    await api("/api/demande", { action: "reglage", cleNotification: $("#notif-cle").value.trim() });
    $("#notif-cle").value = "";
    toast("Réglage enregistré");
    chargerDemandes();
  } catch (ex) { toast("Échec : " + ex.message, true); }
});
$("#notif-essai").addEventListener("click", async () => {
  try {
    const r = await api("/api/demande", { action: "essai" });
    toast("Mail d'essai envoyé à " + r.email);
  } catch (ex) { toast("Le mail d'essai n'est pas parti : " + ex.message, true); }
});

/* ---------- Démarrage ---------- */
connexionParLien();
