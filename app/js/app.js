/* Piste en vue — ACCUEIL, salon, menu, aide ; relie la partie (partie.js) à la table (table.js). */
window.App = window.App || {};
App.VERSION = '0.2.1';
(() => {
'use strict';
const J = App.partie, T = App.table, tel = document.getElementById('tel'), $ = (q, r = document) => r.querySelector(q);
const CROIX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const MODES = '<div class="modes" role="group" aria-label="Apparence"><button data-mode="auto">Auto</button><button data-mode="clair">Clair</button><button data-mode="sombre">Sombre</button></div>';

tel.insertAdjacentHTML('beforeend', `
<section class="accueil" id="accueil"><h1><span>Piste</span><br><span>en vue</span></h1><p>À deux, en silence, posez l'avion.</p>${MODES}
  <div class="actions" id="entree"><button class="bouton" id="reprendre" hidden>Reprendre le vol</button><button class="bouton" id="creer">Créer une partie</button>
    <div class="duo"><button class="bouton second" id="code">J'ai un code</button><button class="bouton second" id="seul">S'entraîner</button></div><div class="trio"><button class="texte" id="aide">Comment jouer</button><button class="texte" id="carte">Aéroports</button><button class="texte" id="carnet">Carnet</button></div></div>
  <div class="salon" id="saisie" hidden><label for="champ">Code de la partie</label><input class="saisie" id="champ" type="text" maxlength="5" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go">
    <p class="note" id="erreur" role="alert"></p><button class="bouton large" id="rejoindre">Rejoindre</button><button class="texte" data-retour>Retour</button></div>
  <div class="salon" id="salon" hidden><label>Code de la partie</label><div class="ligne"><div class="code" id="lettres"></div><button class="petit" id="partager">Envoyer</button></div>
    <button class="choix" id="aerosalon"></button><div class="sieges"><div class="siege" id="s0"></div><div class="siege" id="s1"></div></div><p class="note" id="notesalon"></p>
    <button class="bouton large" id="partir">Prendre les commandes</button><div class="duo"><button class="texte" id="changer">Échanger</button><button class="texte" id="annuler">Quitter</button></div></div></section>
<div class="voile" id="voile" hidden></div><section class="feuille" id="feuille" role="dialog" aria-modal="true" aria-labelledby="titrefeuille" hidden><header><h2 id="titrefeuille"></h2><button class="fermer" aria-label="Fermer">${CROIX}</button></header><div class="corps" id="corps"></div></section>
<div class="mot-bref" id="bref" role="status"></div>`);

/* ---------- Petits messages et feuilles ---------- */
let tBref; const bref = (t) => { const b = $('#bref'); b.textContent = t; b.classList.add('vu'); clearTimeout(tBref); tBref = setTimeout(() => b.classList.remove('vu'), 3800); };
function feuille(titre, html) {
  $('#titrefeuille').textContent = titre; $('#corps').onclick = null; $('#corps').innerHTML = html; $('#corps').scrollTop = 0; const F = [$('#voile'), $('#feuille')]; F.forEach((e) => { e.hidden = false; e.getBoundingClientRect(); e.classList.add('vu'); }); marque(); marqueSon(); $('.fermer').focus({ preventScroll: true });
}
let tFeuille; const ferme = () => { const F = [$('#voile'), $('#feuille')]; F.forEach((e) => e.classList.remove('vu')); clearTimeout(tFeuille); tFeuille = setTimeout(() => F.forEach((e) => { if (!e.classList.contains('vu')) e.hidden = true; }), 460); };
$('#voile').onclick = ferme; $('.fermer').onclick = ferme;

const SONS = '<div class="modes" role="group" aria-label="Son"><button data-son="1">Activé</button><button data-son="">Coupé</button></div>';
const CONSEILS = '<div class="modes" role="group" aria-label="Conseils en vol"><button data-conseils="1">Affichés</button><button data-conseils="">Masqués</button></div>';
const AIDE = `
<p>Vous gagnez ou perdez ensemble. En 7 manches, amenez l'avion sur la piste, à plat, tout sorti et bien freiné.</p>
<h3>Une manche</h3><p>Parlez de la stratégie avant de lancer, jamais de vos dés. Ensuite, silence : posez un dé chacun votre tour. L'autre ne voit un dé qu'une fois posé.</p>
<h3>Ailes, chacun un dé</h3><p>L'avion penche de l'écart entre vos deux dés, du côté du plus grand. À 3 crans, il décroche.</p>
<h3>Gaz, chacun un dé</h3><p>Les deux dés s'additionnent : l'avion avance de 0, 1 ou 2 cases selon la jauge. Ne quittez jamais une case où il reste un avion.</p>
<h3>Train et freins, au pilote</h3><p>Sortez les trois trains, dans l'ordre que vous voulez. Les freins se serrent avec un 2, puis un 4, puis un 6.</p>
<h3>Volets, au copilote</h3><p>Sortez les quatre, de gauche à droite.</p>
<h3>Radio</h3><p>Écarte un avion : un 1 vise votre case, un 2 la case devant, et ainsi de suite.</p>
<h3>Café</h3><p>Chaque dé posé ici vaut un café. Un café change un dé de 1, au moment de le poser.</p>
<h3>Relance</h3><p>Une à la manche 1, une à la manche 5. Chacun relance les dés de son choix parmi ceux qui lui restent.</p>
<h3>La dernière manche</h3><p>Sur la piste, le total des gaz ne doit pas dépasser vos freins.</p>
<h3>Les aéroports</h3><p>Chaque réussite en ouvre un plus difficile. Une rafale penche l'avion d'un cran au début de la manche, sans jamais le faire décrocher à elle seule.</p>`;
const aide = () => feuille('Comment jouer', AIDE);
$('#aide').onclick = aide;
$('#bilan').onclick = () => feuille('Le vol, manche par manche', T.bilan());
/* L'aéroport : celui de la partie s'il y en a une, sinon le dernier choisi ici. */
const prefere = () => { const i = App.stock.lire('aero'); return Number.isInteger(i) && App.moteur.AEROPORTS[i] && App.carnet.ouvert(i) ? i : 0; };
const enPartie = () => J.P && !J.solo && tel.dataset.ecran !== 'partie' && (J.P.phase === 'salon' || J.P.phase === 'fini');
function carte() {
  feuille('Aéroports', App.carnet.carte(enPartie() || (J.P && tel.dataset.ecran === 'fin') ? J.P.ap : prefere()));
  $('#corps').onclick = async (e) => {
    const b = e.target.closest('[data-aero]'); if (!b) return; const a = +b.dataset.aero;
    if (enPartie() && !J.deux) return bref("Attendez l'autre joueur pour choisir.");
    App.stock.ecrire('aero', a); ferme();
    if (J.P && a !== J.P.ap && (enPartie() || (J.solo && J.P.phase === 'fini'))) await J.propose({ k: 'aero', a });
    else if (!J.P) bref(`Aéroport choisi : ${App.moteur.AEROPORTS[a].nom}.`);
  };
}
$('#carte').onclick = carte; $('#aeros').onclick = carte; $('#aerosalon').onclick = carte;
$('#carnet').onclick = () => feuille('Carnet de vol', App.carnet.page());

$('#menu').onclick = () => {
  feuille('Menu', `${J.solo || !J.code ? '' : `<p>Code de la partie : <b>${J.code}</b></p>`}<h3>Apparence</h3>${MODES}<h3>Son</h3>${SONS}<p>Le bouton silencieux de l'iPhone coupe aussi les sons.</p><h3>Conseils en vol</h3>${CONSEILS}<div class="pile"><button class="bouton second" id="m-aide">Comment jouer</button><button class="bouton second" id="m-quitter">Quitter le vol</button></div>`);
  $('#m-aide').onclick = aide;
  $('#m-quitter').onclick = (e) => { const b = e.currentTarget; if (b.dataset.sur) { ferme(); quitte(); } else { b.dataset.sur = 1; b.textContent = J.solo ? 'Oui, arrêter ce vol' : 'Oui, quitter pour de bon'; } };
};

/* ---------- Apparence ---------- */
const marque = () => document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === App.theme.mode));
const marqueSon = () => { document.querySelectorAll('[data-son]').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.son === App.son.actif)); document.querySelectorAll('[data-conseils]').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.conseils === App.conseils.actifs)); };
App.theme.quand = (t) => { Scene.theme(t); marque(); };
tel.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) App.theme.choisit(b.dataset.mode); const n = e.target.closest('[data-son]'); if (n) { App.son.regle(!!n.dataset.son); marqueSon(); } const c = e.target.closest('[data-conseils]'); if (c) { App.conseils.regle(!!c.dataset.conseils); marqueSon(); } });

/* ---------- Accueil et salon ---------- */
const volet = (id) => { // une seule carte à la fois en bas de l'accueil
  ['entree', 'saisie', 'salon'].forEach((k) => { $('#' + k).hidden = k !== id; }); if (id === 'entree') { const v = J.aReprendre(); $('#reprendre').hidden = !v; $('#creer').classList.toggle('second', !!v); }
  if (!T.calme && id !== 'entree') $('#' + id).animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 560, easing: T.DOUX });
};
T.quandEcran = (n) => { $('#accueil').classList.toggle('part', n !== 'accueil'); $('#accueil').inert = n !== 'accueil'; $('.bord').inert = n !== 'partie'; $('#fin').inert = n !== 'fin'; veille(); };
function accueil() { vuSalon = ''; T.accueil(); volet('entree'); }
function quitte() { J.quitter(); accueil(); }
let vuSalon = '', vuAero = '';
function salon() {
  if (!J.P || J.solo || tel.dataset.ecran !== 'accueil') return; const P = J.P;
  if (P.phase === 'quitte') { J.quitter(); accueil(); return bref("L'autre joueur a quitté la partie."); }
  if (P.phase !== 'salon') return;
  if (vuSalon !== J.code) {
    vuSalon = J.code; $('#lettres').innerHTML = [...J.code].map((l) => `<span>${l}</span>`).join(''); volet('salon');
    if (!T.calme) document.querySelectorAll('#lettres span').forEach((e, i) => e.animate([{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 240 + i * 70, easing: T.DOUX, fill: 'backwards' }));
  }
  $('#aerosalon').textContent = App.moteur.AEROPORTS[P.ap].nom + ' · changer';
  const la = { a: true, b: J.deux };
  [0, 1].forEach((j) => {
    const qui = P.pil === 'a' ? 'ab'[j] : 'ba'[j], n = qui === J.moi ? 'Vous' : la[qui] ? 'Votre équipier' : 'En attente', cle = n + j, c = $('#s' + j); if (c.dataset.vu === cle) return;
    c.dataset.vu = cle; c.innerHTML = `<span>${n}<small>${j ? 'Copilote' : 'Pilote'}</small></span>`; if (n !== 'En attente') { const d = T.creeDe(j ? 3 : 5, j); c.prepend(d); T.roule(d, 0); }
  });
  if (J.deux && J.moi === 'a' && vuAero !== J.code) { vuAero = J.code; const a = prefere(); if (a && !P.vol && !P.ap) J.propose({ k: 'aero', a }); }
  $('#partir').disabled = !J.deux; $('#notesalon').textContent = !J.enLigne ? 'Connexion coupée, on réessaie.' : J.deux ? '' : "Donnez ce code à l'autre joueur, ou envoyez-lui le lien.";
}
const occupe = async (b, f) => { if (b.disabled) return; b.disabled = true; try { return await f(); } finally { b.disabled = false; } };
$('#creer').onclick = (e) => occupe(e.currentTarget, async () => { T.ouvre(false); try { await J.creer(); salon(); } catch (err) { accueil(); bref(J.SOUS_TITRE[err.type] || J.SOUS_TITRE.reseau); } });
$('#code').onclick = () => { $('#erreur').textContent = ''; volet('saisie'); $('#champ').focus({ preventScroll: true }); };
$('#champ').oninput = (e) => { const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v !== e.target.value) e.target.value = v; $('#erreur').textContent = ''; };
$('#champ').onkeydown = (e) => { if (e.key === 'Enter') $('#rejoindre').click(); };
$('#champ').onblur = () => scrollTo(0, 0);
$('#rejoindre').onclick = (e) => occupe(e.currentTarget, async () => {
  if ($('#champ').value.length !== 5) { $('#erreur').textContent = 'Le code compte 5 lettres ou chiffres.'; return; }
  $('#champ').blur(); T.ouvre(true); try { await J.rejoindre($('#champ').value); if (J.P.phase === 'salon') salon(); } catch (err) { $('#erreur').textContent = J.SOUS_TITRE[err.type] || J.SOUS_TITRE.reseau; }
});
document.querySelector('[data-retour]').onclick = () => volet('entree');
$('#reprendre').onclick = () => { T.ouvre(true); if (!J.reprendre()) accueil(); else salon(); };
$('#seul').onclick = () => { T.ouvre(false); J.entrainement(prefere()); };
$('#partir').onclick = (e) => { if (J.deux) occupe(e.currentTarget, () => J.propose({ k: 'depart', p: J.P.pil })); };
$('#changer').onclick = async () => { if (J.deux) await J.propose({ k: 'roles', p: J.P.pil === 'a' ? 'b' : 'a' }); else bref("Attendez l'autre joueur pour échanger."); };
$('#annuler').onclick = quitte; $('#finir').onclick = quitte;
$('#partager').onclick = async () => {
  const url = J.lien(), text = `Rejoins mon vol dans Piste en vue. Code : ${J.code}`;
  try { if (navigator.share) return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); bref('Lien copié.'); } catch (e) { bref('Le code à donner : ' + J.code); }
};

/* ---------- La partie parle à l'écran ---------- */
J.quand = (type, d) => {
  if (type === 'coup') { T.recoit(d); if (d.e.k === 'aero' && tel.dataset.ecran === 'fin') bref(`Prochain vol : ${App.moteur.AEROPORTS[d.e.a].nom}.`); }
  else if (type === 'fermee') { ferme(); accueil(); return bref("Cette partie n'existe plus."); }
  T.pastille(); salon();
};
T.quandPhase = salon;

/* ---------- Écran allumé pendant le vol, clavier, lien reçu ---------- */
let verrou = null;
async function veille() {
  const veut = tel.dataset.ecran !== 'accueil' && document.visibilityState === 'visible';
  try { if (veut && !verrou && navigator.wakeLock) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } else if (!veut && verrou) { const v = verrou; verrou = null; await v.release(); } } catch (e) { verrou = null; }
}
document.addEventListener('visibilitychange', veille);
/* Vieille icône (barre d'état translucide) : page sous l'heure ET fenêtre trop courte. Une icône neuve a une encoche à 0. */
const icone = () => { const e = Math.max(screen.width, screen.height) - innerHeight, haut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--encoche')) || 0;
  if (!document.activeElement.matches('input')) document.documentElement.classList.toggle('vieille-icone', (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) && haut > 20 && e > 20 && e < 400); };
icone(); ['resize', 'pageshow'].forEach((n) => addEventListener(n, () => setTimeout(icone, 350)));
if (window.visualViewport) visualViewport.addEventListener('resize', () => { const h = innerHeight - visualViewport.height; tel.style.setProperty('--clavier', (h > 120 && !$('#saisie').hidden ? h : 0) + 'px'); });
function lienRecu() {
  const m = location.hash.slice(1).toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(m)) return;
  history.replaceState(null, '', location.pathname); if (J.P) return bref('Quittez ce vol pour en rejoindre un autre.');
  $('#champ').value = m; $('#erreur').textContent = ''; volet('saisie');
}
addEventListener('hashchange', lienRecu);

App.theme.applique(); Decors.demarre(); accueil(); lienRecu(); App.update.init();
})();
