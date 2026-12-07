/* Rougemont Triathlon – fonctionnement du site.
   Il n'est pas nécessaire de modifier ce fichier : les contenus
   (horaires, actualités, photos, coordonnées) sont dans le dossier "donnees". */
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

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const telHref = t => "tel:+33" + String(t).replace(/\D/g, "").replace(/^0/, "");

const ICONES = {
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.2A4.8 4.8 0 1 0 12 16.8 4.8 4.8 0 0 0 12 7.2zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2zM17 5.8a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zM21 8.1c-.1-1.5-.4-2.9-1.5-4s-2.5-1.4-4-1.5C14 2.5 10 2.5 8.5 2.6c-1.5.1-2.9.4-4 1.5S3.1 6.6 3 8.1C2.9 9.6 2.9 14.4 3 15.9c.1 1.5.4 2.9 1.5 4s2.5 1.4 4 1.5c1.5.1 5.5.1 7 0 1.5-.1 2.9-.4 4-1.5s1.4-2.5 1.5-4c.1-1.5.1-6.3 0-7.8zm-2 9.6a3.2 3.2 0 0 1-1.8 1.8c-1.2.5-4.2.4-5.2.4s-4 .1-5.2-.4a3.2 3.2 0 0 1-1.8-1.8c-.5-1.2-.4-4.2-.4-5.7s-.1-4.5.4-5.7A3.2 3.2 0 0 1 6.8 4.5C8 4 11 4.1 12 4.1s4-.1 5.2.4a3.2 3.2 0 0 1 1.8 1.8c.5 1.2.4 4.2.4 5.7s.1 4.5-.4 5.7z"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>',
  lieu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
};

const reseaux = () => [
  ["facebook", "Facebook", CLUB.facebook],
  ["instagram", "Instagram", CLUB.instagram],
];

/* ---------- En-tête et pied de page (identiques sur toutes les pages) ---------- */
// Menu du haut : un lien simple, ou un menu déroulant [titre, [[lien, libellé], …]]
const MENU = [
  ["index.html", "Accueil"],
  ["Le club", [
    ["le-club.html", "Présentation"],
    ["le-club.html#dirigeants", "Les dirigeants"],
    ["tenues.html", "Nos tenues"],
    ["partenaires.html", "Partenaires"],
  ]],
  ["Pratiquer", [
    ["disciplines.html", "Nos disciplines"],
    ["entrainements.html", "Entraînements"],
    ["rejoindre.html#pass-club", "Essai gratuit 1 mois"],
    ["rejoindre.html#pass-sport", "Pass'Sport"],
  ]],
  ["actualites.html", "Actualités"],
  ["photos.html", "Photos"],
  ["contact.html", "Contact"],
];
const PAGES_PIED = [
  ["index.html", "Accueil"], ["le-club.html", "Le club"], ["disciplines.html", "Nos disciplines"],
  ["entrainements.html", "Entraînements"], ["actualites.html", "Actualités"], ["photos.html", "Photos"],
  ["rejoindre.html", "Rejoindre le club"], ["tenues.html", "Nos tenues"], ["partenaires.html", "Partenaires"],
  ["contact.html", "Contact"],
];
const pageDe = href => href.split("#")[0].replace(".html", "");

// Sur le nom de domaine du club, chaque page indique son adresse officielle (référencement)
if (location.hostname.endsWith("rougemont-triathlon.fr") && !document.querySelector('link[rel="canonical"]')) {
  const lien = document.createElement("link");
  lien.rel = "canonical";
  lien.href = ADRESSE_OFFICIELLE + (location.pathname === "/index.html" ? "/" : location.pathname);
  document.head.appendChild(lien);
}

function renderLayout() {
  const page = document.body.dataset.page;
  const socialLinks = cls => reseaux()
    .map(([k, label, url]) => `<a class="${cls}" href="${esc(url || "#")}" ${url ? 'target="_blank" rel="noopener"' : ""} aria-label="${label}" title="${label}">${ICONES[k]}</a>`)
    .join("");

  $("#site-header").innerHTML = `
    <div class="topbar">
      <div class="container topbar__inner">
        <span class="topbar__item">${ICONES.lieu}${esc(CLUB.ville)}</span>
        <a class="topbar__item" href="${telHref(CLUB.telephone)}">${ICONES.tel}${esc(CLUB.telephone)}</a>
        <a class="topbar__item topbar__mail" href="mailto:${esc(CLUB.email)}">${ICONES.mail}${esc(CLUB.email)}</a>
        <span class="topbar__social">${socialLinks("topbar__icon")}</span>
      </div>
    </div>
    <div class="mainbar">
      <div class="container mainbar__inner">
        <a href="index.html" class="brand">
          <img src="images/logo.svg" alt="">
          <span><strong>Rougemont</strong><em>Triathlon</em></span>
        </a>
        <button class="burger" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
        <nav class="nav">
          ${MENU.map(([a, b]) => Array.isArray(b)
            ? `<div class="nav__groupe${b.some(([h]) => pageDe(h) === page) ? " active" : ""}">
                <button type="button" class="nav__titre" aria-expanded="false">${a}<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
                <div class="nav__sous">${b.map(([h, l]) => `<a href="${h}">${l}</a>`).join("")}</div>
              </div>`
            : `<a href="${a}"${pageDe(a) === page ? ' class="active" aria-current="page"' : ""}>${b}</a>`).join("")}
          <a href="rejoindre.html" class="btn btn--red btn--sm${page === "rejoindre" ? " is-active" : ""}">Rejoindre le club</a>
        </nav>
      </div>
    </div>`;

  $("#site-footer").innerHTML = `
    <div class="container footer__grid">
      <div>
        <img src="images/logo.svg" alt="Rougemont Triathlon" class="footer__logo">
        <p>Le sport ensemble, l'aventure en équipe ! Duathlon, course à pied, vélo et Bike &amp; Run, avec une place privilégiée pour les jeunes.</p>
        <p class="footer__slogan">Ensemble, faisons grandir les champions de demain !</p>
        <div class="footer__fftri">
          <span class="footer__logos">
            <a href="https://www.fftri.com" target="_blank" rel="noopener"><img src="images/fftri.svg" alt="Fédération Française de Triathlon"></a>
            <img src="images/ligue-bfc.png" alt="Ligue régionale de triathlon Bourgogne-Franche-Comté">
          </span>
          <span>Club affilié à la Fédération Française de Triathlon (FFTRI)${CLUB.affiliationFFTRI ? " – N°" + esc(CLUB.affiliationFFTRI) : ""} et à la Ligue Bourgogne-Franche-Comté</span>
        </div>
      </div>
      <div>
        <h4>Le site</h4>
        <ul>${PAGES_PIED.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul>
      </div>
      <div>
        <h4>Contact</h4>
        <ul>
          <li>${esc(CLUB.adresse)}</li>
          <li><a href="${telHref(CLUB.telephone)}">${esc(CLUB.telephone)}</a></li>
          <li><a href="mailto:${esc(CLUB.email)}">${esc(CLUB.email)}</a></li>
        </ul>
      </div>
      <div>
        <h4>Suivez-nous</h4>
        <div class="footer__social">${socialLinks("social")}</div>
      </div>
    </div>
    <div class="container footer__bottom">
      <span>© ${new Date().getFullYear()} ${esc(CLUB.nom)}${CLUB.forme ? " · " + esc(CLUB.forme) : ""}${CLUB.rna ? " · RNA " + esc(CLUB.rna) : ""}${CLUB.siret ? " · SIRET " + esc(CLUB.siret) : ""}</span>
      ${CLUB.credit ? `<span>${esc(CLUB.credit)}</span>` : ""}
    </div>`;

  const burger = $(".burger"), nav = $(".nav");
  burger.addEventListener("click", () => burger.setAttribute("aria-expanded", nav.classList.toggle("open")));
  // Menus déroulants : ouverture au clic (et au survol sur ordinateur, voir CSS)
  const groupes = [...document.querySelectorAll(".nav__groupe")];
  groupes.forEach(g => $(".nav__titre", g).addEventListener("click", e => {
    e.stopPropagation();
    const ouvert = !g.classList.contains("open");
    groupes.forEach(x => { x.classList.remove("open"); $(".nav__titre", x).setAttribute("aria-expanded", "false"); });
    g.classList.toggle("open", ouvert);
    $(".nav__titre", g).setAttribute("aria-expanded", String(ouvert));
  }));
  if (!renderLayout.fermeture) {
    renderLayout.fermeture = true;
    document.addEventListener("click", () => document.querySelectorAll(".nav__groupe.open").forEach(g => g.classList.remove("open")));
    document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".nav__groupe.open").forEach(g => g.classList.remove("open")); });
  }

  // Blocs « réseaux sociaux » et coordonnées présents dans les pages
  document.querySelectorAll("[data-socials]").forEach(el => {
    el.innerHTML = reseaux().map(([k, label, url]) => `
      <a class="social-card" href="${esc(url || "#")}" ${url ? 'target="_blank" rel="noopener"' : ""}>
        <span class="social">${ICONES[k]}</span>
        <span><strong>${label}</strong><small>${url ? "Suivre le club" : "Bientôt disponible"}</small></span>
      </a>`).join("");
  });
  document.querySelectorAll("[data-licence]").forEach(el => {
    if (CLUB.lienLicenceFFTRI) el.href = CLUB.lienLicenceFFTRI; else el.remove();
  });
  document.querySelectorAll("[data-passclub]").forEach(el => {
    if (CLUB.lienPassClub) el.href = CLUB.lienPassClub; else el.remove();
  });
  document.querySelectorAll("[data-club]").forEach(el => {
    const k = el.dataset.club;
    el.textContent = CLUB[k];
    if (k === "telephone") el.href = telHref(CLUB.telephone);
    if (k === "email") el.href = "mailto:" + CLUB.email;
  });
}

/* ---------- Visionneuse photos ---------- */
function lightbox() {
  const box = document.createElement("div");
  box.className = "lightbox";
  box.hidden = true;
  box.innerHTML = '<button class="lightbox__close" aria-label="Fermer">×</button><figure><img alt=""><figcaption></figcaption></figure>';
  document.body.appendChild(box);
  const img = $("img", box), cap = $("figcaption", box);
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-zoom]");
    if (a) {
      e.preventDefault();
      img.src = a.getAttribute("href");
      cap.textContent = a.dataset.zoom;
      box.hidden = false;
    } else if (!box.hidden && e.target !== img) box.hidden = true;
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") box.hidden = true; });
}

/* ---------- Entraînements ---------- */
const ORDRE = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const minutes = h => {
  const m = String(h || "").match(/(\d{1,2})\s*[h:]\s*(\d{0,2})/i);
  return m ? Number(m[1]) * 60 + Number(m[2] || 0) : 0;
};
const isTrue = v => v === true || ["true", "oui", "x", "1", "annule"].includes(norm(v));
function prepareSessions(list) {
  return list
    .filter(s => s && s.jour)
    .map(s => ({ ...s, annule: isTrue(s.annule) }))
    .sort((a, b) => (ORDRE.indexOf(norm(a.jour)) - ORDRE.indexOf(norm(b.jour))) || minutes(a.debut) - minutes(b.debut));
}

// Encart affiché tant qu'aucun créneau n'est confirmé
const horairesAConfirmer = () => `
  <div class="horaires-vide">
    <strong>Les créneaux d'entraînement sont en cours de validation.</strong>
    <p>Contactez-nous pour connaître les horaires.</p>
    <div class="hero__actions">
      <a href="${telHref(CLUB.telephone)}" class="btn btn--red btn--sm">${esc(CLUB.telephone)}</a>
      <a href="mailto:${esc(CLUB.email)}" class="btn btn--outline btn--sm" style="text-transform:none">${esc(CLUB.email)}</a>
    </div>
  </div>`;

// Planning hebdomadaire, regroupé par jour
function renderTrainings(list, info) {
  const sessions = prepareSessions(list);
  document.querySelectorAll("[data-info]").forEach(el => { el.hidden = !info; el.textContent = info || ""; });

  const jours = [];
  sessions.forEach(s => {
    const j = jours.find(x => norm(x.jour) === norm(s.jour));
    j ? j.items.push(s) : jours.push({ jour: s.jour, items: [s] });
  });

  const html = !sessions.length
    ? horairesAConfirmer()
    : `<table class="planning">
        <thead><tr><th>Jour</th><th>Horaire</th><th>Groupe</th><th>Activité</th><th>Lieu</th></tr></thead>
        ${jours.map(j => `<tbody>${j.items.map((s, i) => `
          <tr class="${s.annule ? "is-cancel" : ""}">
            ${i === 0 ? `<th scope="rowgroup" rowspan="${j.items.length}" class="planning__day">${esc(j.jour)}</th>` : ""}
            <td class="planning__time" data-label="Horaire">${esc(s.debut)}${s.fin ? " – " + esc(s.fin) : ""}</td>
            <td data-label="Groupe"><strong>${esc(s.groupe)}</strong>${s.annule ? ' <span class="tag tag--red">Annulé</span>' : ""}</td>
            <td data-label="Activité">${esc(s.activite)}</td>
            <td data-label="Lieu">${esc(s.lieu)}${s.note ? `<small>${esc(s.note)}</small>` : ""}</td>
          </tr>`).join("")}</tbody>`).join("")}
      </table>`;
  // Notes fixes sous le planning (mauvais temps, section adultes)
  const notes = [
    DATA.notes.meteo ? `<p class="planning-note planning-note--meteo"><strong>Mauvais temps :</strong> ${esc(DATA.notes.meteo)}</p>` : "",
    DATA.notes.adultes ? `<p class="planning-note">${esc(DATA.notes.adultes)}</p>` : "",
  ].join("");
  document.querySelectorAll("[data-planning]").forEach(el => { el.innerHTML = html + (sessions.length ? notes : ""); });
}

// Contenu : celui de l'espace admin s'il existe, sinon les fichiers du dossier "donnees"
const DATA = {
  actualites: typeof ACTUALITES !== "undefined" ? ACTUALITES : null,
  albums: typeof ALBUMS !== "undefined" ? ALBUMS : null,
  entrainements: typeof ENTRAINEMENTS !== "undefined" ? ENTRAINEMENTS : null,
  info: typeof INFO_DU_MOMENT !== "undefined" ? INFO_DU_MOMENT : "",
  sponsors: typeof SPONSORS !== "undefined" ? SPONSORS : [],
  maillot: typeof MAILLOT !== "undefined" ? MAILLOT : {},
  bureau: typeof BUREAU !== "undefined" ? BUREAU : null,
  notes: {
    meteo: typeof NOTE_MAUVAIS_TEMPS !== "undefined" ? NOTE_MAUVAIS_TEMPS : "",
    adultes: typeof NOTE_ADULTES !== "undefined" ? NOTE_ADULTES : "",
  },
};
async function loadAdminContent() {
  try {
    const res = await fetch("donnees/contenu.json", { cache: "no-cache" });
    if (!res.ok) return;
    const c = await res.json();
    if (Array.isArray(c.actualites)) DATA.actualites = c.actualites;
    if (Array.isArray(c.albums)) DATA.albums = c.albums;
    if (Array.isArray(c.sponsors)) {
      // lienFixe : le lien du fichier sponsors.js s'affiche si la fiche du site pilote n'en a pas
      const defaut = nom => (typeof SPONSORS !== "undefined" ? SPONSORS : []).find(d => d.lienFixe && d.nom === nom);
      DATA.sponsors = c.sponsors.map(s => (s.site || !defaut(s.nom) ? s : { ...s, site: defaut(s.nom).site }));
    }
    if (c.maillot && typeof c.maillot === "object") DATA.maillot = c.maillot;
    if (Array.isArray(c.entrainements)) { DATA.entrainements = c.entrainements; DATA.info = c.info || ""; }
    if (Array.isArray(c.bureau) && c.bureau.length) DATA.bureau = c.bureau;
    if (c.notes && typeof c.notes === "object") DATA.notes = { meteo: c.notes.meteo || "", adultes: c.notes.adultes || "" };
    // Coordonnées et réseaux du club : on réaffiche en-tête et pied de page
    if (c.club && typeof c.club === "object" && typeof CLUB !== "undefined") {
      for (const [k, v] of Object.entries(c.club)) if (typeof v === "string" && (v || ["facebook", "instagram", "lienLicenceFFTRI", "lienPassClub"].includes(k))) CLUB[k] = v;
      renderLayout();
    }
  } catch { /* pas de serveur : on garde les fichiers du dossier donnees */ }
}

function loadTrainings() {
  if (DATA.entrainements) renderTrainings(DATA.entrainements, DATA.info);
}

/* ---------- Actualités ---------- */
const slug = a => (a.date + "-" + norm(a.titre)).replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
const parseDate = str => {
  const m = String(str || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
const dateLongue = d => { const x = parseDate(d); return x ? x.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : d; };
const actusTriees = () => [...DATA.actualites].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

function newsCard(a) {
  return `
    <article class="news-card">
      <a href="actualites.html?a=${slug(a)}" class="news-card__img">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : ""}</a>
      <div class="news-card__body">
        <p class="meta"><span class="cat">${esc(a.categorie)}</span><time>${esc(dateLongue(a.date))}</time></p>
        <h3><a href="actualites.html?a=${slug(a)}">${esc(a.titre)}</a></h3>
        <p>${esc(a.resume)}</p>
        <a href="actualites.html?a=${slug(a)}" class="more">Lire la suite</a>
      </div>
    </article>`;
}

function renderNews() {
  if (!DATA.actualites) return;
  const latest = $("#news-latest");
  if (latest) latest.innerHTML = actusTriees().slice(0, 3).map(newsCard).join("");

  const list = $("#news-list");
  if (!list) return;
  const id = new URLSearchParams(location.search).get("a");
  const art = id && DATA.actualites.find(a => slug(a) === id);
  if (art) {
    document.title = art.titre + " – Rougemont Triathlon";
    $("#news-title").textContent = art.titre;
    $("#news-intro").innerHTML = `<span class="cat">${esc(art.categorie)}</span> ${esc(dateLongue(art.date))}`;
    list.className = "article";
    list.innerHTML = `
      ${art.image ? `<img src="${esc(art.image)}" alt="" class="article__img">` : ""}
      <div class="article__text">${(art.texte || []).map(p => `<p>${esc(p)}</p>`).join("")}</div>
      <a href="actualites.html" class="btn btn--outline">← Toutes les actualités</a>`;
  } else {
    list.innerHTML = actusTriees().map(newsCard).join("");
  }
}

/* ---------- Photos ---------- */
// Album automatique : les photos ajoutées aux actualités depuis le site pilote,
// de la plus récente à la plus ancienne, si elles ne sont pas déjà dans un album
function albumVieDuClub() {
  const dejaLa = new Set(DATA.albums.flatMap(al => al.photos.map(p => p.src)));
  const sansEmoji = t => String(t).replace(/[\p{Extended_Pictographic}‍️]/gu, "").replace(/\s+/g, " ").trim();
  const photos = (DATA.actualites ? actusTriees() : [])
    .filter(a => /^(\/api\/media|images\/uploads\/)/.test(String(a.image || "")) && !dejaLa.has(a.image))
    .map(a => ({ src: a.image, legende: sansEmoji(a.titre) }));
  return photos.length ? [{ titre: "Vie du club", date: "Dernières photos", photos }] : [];
}

function renderPhotos() {
  if (!DATA.albums) return;
  DATA.albums = [...albumVieDuClub(), ...DATA.albums];
  const strip = $("#photo-strip");
  if (strip) {
    const all = DATA.albums.flatMap(al => al.photos).slice(0, 5);
    strip.innerHTML = all.map(p => `<a href="${esc(p.src)}" data-zoom="${esc(p.legende)}"><img src="${esc(p.src)}" alt="${esc(p.legende)}" loading="lazy"></a>`).join("");
  }
  const albums = $("#albums");
  if (!albums) return;
  albums.innerHTML = DATA.albums.map(al => `
    <section class="album">
      <div class="album__head"><h2>${esc(al.titre)}</h2><span>${esc(al.date)} · ${al.photos.length} photo${al.photos.length > 1 ? "s" : ""}</span></div>
      <div class="album__grid">
        ${al.photos.map(p => `
          <a href="${esc(p.src)}" data-zoom="${esc(p.legende)}" class="album__item">
            <img src="${esc(p.src)}" alt="${esc(p.legende)}" loading="lazy">
            <span>${esc(p.legende)}</span>
          </a>`).join("")}
      </div>
    </section>`).join("");
}

/* ---------- Sponsors ---------- */
// Planches des tenues du club (face et dos) affichées sous la trifonction 3D
const TENUES = [
  { src: "images/tenues/trifonction-enfant.webp", titre: "Trifonction enfant sans manches (réf. 2378)" },
  { src: "images/tenues/trifonction-femme.webp", titre: "Trifonction femme sans manches (réf. 2317)" },
  { src: "images/tenues/trifonction-manches.webp", titre: "Trifonction à manches (réf. 2795)" },
  { src: "images/tenues/tenue-cycliste.webp", titre: "Tenue cycliste : maillot et cuissard" },
  { src: "images/tenues/maillot-manches-longues.webp", titre: "Maillot manches longues demi-saison (réf. 2165)" },
  { src: "images/tenues/gilet.webp", titre: "Gilet sans manches, 3 poches arrière (réf. 1705)" },
];
function renderSponsors() {
  const sponsors = (DATA.sponsors || []).filter(s => s && (s.nom || s.logo));

  // Bandeau défilant : les logos des sponsors, ou le logo du club en attendant
  const band = $("[data-sponsor-band]");
  if (band) {
    const items = sponsors.length
      ? sponsors.map(s => `<a href="partenaires.html" class="marquee__item" title="${esc(s.nom)}">${s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.nom)}"${s.fondLogo ? ` class="logo-fond" style="background:${esc(s.fondLogo)}"` : ""}>` : `<span>${esc(s.nom)}</span>`}</a>`)
      : [`<span class="marquee__item"><img src="images/logo.png" alt="Rougemont Triathlon"></span>`];
    // on répète les logos pour remplir la largeur, puis on double pour une boucle sans coupure
    let row = [];
    while (row.length < 10) row = row.concat(items);
    const half = row.join("");
    band.innerHTML = `<div class="marquee__track">${half}${half.replace(/<a /g, '<a tabindex="-1" aria-hidden="true" ')}</div>`;
  }

  const list = $("#sponsors-list");
  if (list) {
    list.innerHTML = sponsors.map(s => `
      <article class="sponsor-card">
        <div class="sponsor-card__logo"${s.fondLogo ? ` style="background:${esc(s.fondLogo)};border-color:${esc(s.fondLogo)}"` : ""}>${s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.nom)}" loading="lazy">` : `<span>${esc(s.nom)}</span>`}</div>
        <div class="sponsor-card__body">
          <h3>${esc(s.nom)}</h3>
          ${s.activite ? `<p class="cat">${esc(s.activite)}</p>` : ""}
          ${s.description ? `<p>${esc(s.description)}</p>` : ""}
          ${s.site ? `<a href="${esc(s.site)}" target="_blank" rel="noopener" class="more">Voir le site</a>` : ""}
        </div>
      </article>`).join("") + `
      <article class="sponsor-card sponsor-card--empty">
        <div class="sponsor-card__logo"><span>Votre logo ici</span></div>
        <div class="sponsor-card__body">
          <h3>${sponsors.length ? "Rejoignez nos partenaires" : "Nos premiers partenaires arrivent bientôt"}</h3>
          <p>Vous souhaitez soutenir un club de jeunes à Rougemont ? Appelez le <a href="${telHref(CLUB.telephone)}">${esc(CLUB.telephone)}</a> ou écrivez à <a href="mailto:${esc(CLUB.email)}">${esc(CLUB.email)}</a>.</p>
        </div>
      </article>`;
  }

  const maillot = $("#maillot");
  if (maillot) {
    const m = DATA.maillot || {};
    maillot.innerHTML = `
      <div class="prose">
        <span class="kicker">La tenue officielle</span>
        <h2>Les tenues du club</h2>
        <p>${esc(m.texte) || "Le maillot officiel du Rougemont Triathlon est en préparation, aux couleurs du club et de nos partenaires. Il sera dévoilé ici très prochainement."}</p>
      </div>
      <figure class="maillot">
        ${typeof THREE !== "undefined" ? `
          <div class="variantes" role="group" aria-label="Choisir la trifonction">
            <button type="button" class="variante is-active" data-variante="enfant">Trifonction enfant</button>
            <button type="button" class="variante" data-variante="femme">Trifonction femme</button>
          </div>
          <div class="trifonction-3d" data-trifonction-3d aria-label="Trifonction du club en 3D"></div>
          <figcaption>La trifonction officielle du club, en 3D.</figcaption>`
        : m.image ? `<img src="${esc(m.image)}" alt="Les tenues du Rougemont Triathlon">`
        : `<div class="maillot__empty"><img src="images/logo.png" alt=""><span>Maillot bientôt dévoilé</span></div>`}
      </figure>
      <div class="tenues">
        ${TENUES.map(t => `
          <figure class="tenue">
            <a href="${t.src}" data-zoom="${esc(t.titre)}"><img src="${t.src}" alt="${esc(t.titre)}" loading="lazy"></a>
            <figcaption>${esc(t.titre)}</figcaption>
          </figure>`).join("")}
      </div>`;
    maillot.querySelectorAll("[data-variante]").forEach(btn => btn.addEventListener("click", () => {
      maillot.querySelectorAll("[data-variante]").forEach(b => b.classList.toggle("is-active", b === btn));
      if (window.initTrifonction3D) window.initTrifonction3D(btn.dataset.variante);
    }));
    if (window.initTrifonction3D) window.initTrifonction3D();
  }
}

/* ---------- Formulaire de demande d'essai ----------
   La demande est enregistrée par le site (/api/demande) : le club la retrouve
   dans le site pilote, onglet « Demandes », et reçoit un mail si la
   notification est activée. */
function contactForm() {
  const f = $("#contact-form");
  if (!f) return;
  const status = $(".form__status", f);
  const btn = $("button[type=submit]", f);
  const show = (html, ok) => { status.hidden = false; status.className = "form__status " + (ok ? "is-ok" : "is-error"); status.innerHTML = html; };
  // Champ en erreur : message précis, cadre rouge et curseur dans le champ
  const erreur = (champ, msg) => {
    f.querySelectorAll(".is-invalid").forEach(el => el.classList.remove("is-invalid"));
    if (champ) { champ.classList.add("is-invalid"); champ.focus(); }
    show(esc(msg), false);
  };
  f.addEventListener("input", e => e.target.classList?.remove("is-invalid"));

  // Secours : mail déjà rédigé pour le club, envoyé depuis la messagerie du visiteur
  const lienMail = d => {
    const lignes = [
      `Nom : ${d.nom}`, d.age && `Âge de l'enfant : ${d.age}`, d.telephone && `Téléphone : ${d.telephone}`,
      d.email && `E-mail : ${d.email}`, `À recontacter : ${d.rappel}`, d.message && `\nMessage :\n${d.message}`,
    ].filter(Boolean).join("\n");
    return `mailto:${CLUB.email}?subject=${encodeURIComponent(`Demande depuis le site : ${d.objet} – ${d.nom}`)}&body=${encodeURIComponent(lignes)}`;
  };

  f.addEventListener("submit", async e => {
    e.preventDefault();
    if (f._honey.value) return; // robot
    const d = {
      nom: f.nom.value.trim(), age: f.age.value.trim(), telephone: f.telephone.value.trim(), email: f.email.value.trim(),
      rappel: f.rappel.value, objet: f.objet.value, message: f.message.value.trim(),
    };
    if (!d.nom) return erreur(f.nom, "Indiquez votre nom et prénom.");
    if (!d.telephone && !d.email) return erreur(f.telephone, "Indiquez au moins un numéro de téléphone ou une adresse e-mail, pour que le club puisse vous recontacter.");
    if (d.telephone && d.telephone.replace(/\D/g, "").length < 10) return erreur(f.telephone, "Le numéro de téléphone semble incomplet : il faut 10 chiffres (ex : 06 12 34 56 78).");
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return erreur(f.email, "L'adresse e-mail semble incorrecte (ex : prenom.nom@gmail.com).");
    if (d.rappel === "Par téléphone" && !d.telephone) return erreur(f.telephone, "Vous souhaitez être rappelé par téléphone : indiquez votre numéro.");
    if (d.rappel === "Par e-mail" && !d.email) return erreur(f.email, "Vous souhaitez une réponse par e-mail : indiquez votre adresse e-mail.");
    btn.disabled = true;
    btn.textContent = "Envoi en cours…";
    try {
      const res = await fetch("/api/demande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...d, _honey: f._honey.value }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 400) return erreur(null, json.error || "Un champ est mal rempli.");
      if (res.status === 429) return erreur(null, "Plusieurs demandes viennent d'être envoyées : réessayez dans quelques minutes.");
      if (!res.ok || !json.ok) throw new Error(json.error || res.status);
      f.reset();
      show(`Merci ! Votre demande a bien été envoyée. Le club vous recontactera ${esc(d.rappel.toLowerCase())} très rapidement.`, true);
    } catch (err) {
      // Le service d'enregistrement ne répond pas : la demande part par e-mail
      console.warn("Enregistrement de la demande impossible", err);
      show(`Votre demande n'a pas pu être enregistrée sur le site (service momentanément indisponible).<br>
        <a class="btn btn--red btn--sm form__secours" href="${esc(lienMail(d))}">Envoyer ma demande par e-mail</a><br>
        <small>Votre messagerie s'ouvre avec la demande déjà rédigée : cliquez simplement sur « Envoyer ».
        Ou appelez le club au <a href="${telHref(CLUB.telephone)}">${esc(CLUB.telephone)}</a>.</small>`, false);
    } finally {
      btn.disabled = false;
      btn.textContent = "Envoyer la demande";
    }
  });
}

renderLayout();
lightbox();
contactForm();
// Bureau de l'association (page « Le club »)
function renderBureau() {
  if (!DATA.bureau) return;
  document.querySelectorAll("[data-bureau]").forEach(el => {
    const initiales = nom => nom.split(/[\s-]+/).filter(Boolean).slice(0, 2).map(m => m[0].toUpperCase()).join("");
    el.innerHTML = DATA.bureau.map(p => `
      <li class="dirigeant">
        ${p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.nom)}" class="dirigeant__photo" loading="lazy">` : `<span class="dirigeant__photo dirigeant__photo--vide" aria-hidden="true">${esc(initiales(p.nom))}</span>`}
        <span class="dirigeant__texte"><strong>${esc(p.nom)}</strong><span>${esc(p.role)}</span>${p.telephone ? `<a href="${telHref(p.telephone)}">${esc(p.telephone)}</a>` : ""}</span>
      </li>`).join("");
  });
}

loadAdminContent().then(() => {
  loadTrainings();
  renderBureau();
  renderNews();
  renderPhotos();
  renderSponsors();
});
