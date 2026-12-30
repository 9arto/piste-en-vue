/* Piste en vue — LA TABLE : tableau de bord, dés, gestes et animations.
   Montre un par un les évènements du vol (App.partie) dans l'ordre où ils arrivent ; s'il y en a trop, rattrape d'un coup.
   Écrans d'accueil et menus : app.js. Décors : scenes.js. */
window.App = window.App || {};
(() => {
'use strict';
const M = App.moteur, V = App.vol, J = App.partie, A = M.BASE, son = (n) => App.son.joue(n);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (q, r = document) => r.querySelector(q);
const dors = ms => new Promise(r => setTimeout(r, calme ? Math.min(ms, 40) : ms));
const DOUX = 'cubic-bezier(.2,.8,.2,1)', tel = $('#tel');
const AVION = '<path d="M12 1.6c1 0 1.6 1.3 1.6 3v4.2l8 5v2.3l-8-2.5v4.6l2.3 1.8v1.7L12 20.6l-3.9 1.1V20l2.3-1.8v-4.6l-8 2.5v-2.3l8-5V4.6c0-1.7.6-3 1.6-3z" fill="currentColor"/>';
const TASSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v2.5M12.5 3v2.5"/></svg>';
const ONDE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 13v7M8 16.5a5.5 5.5 0 1 1 8 0M5 19a9.5 9.5 0 1 1 14 0"/><circle cx="12" cy="12.5" r="1.4" fill="currentColor"/></svg>';
const place = (id, qui, txt = '') => `<div class="place ${qui}" data-p="${id}">${txt}<span class="halo"></span><span class="temoin"></span></div>`;

/* ---------- Construction de l'écran ---------- */
const X = n => 10 + (n - 2) * 20; // position d'un total sur la jauge des gaz
tel.insertAdjacentHTML('beforeend', `
<div class="haut"><b id="manche"></b><span class="droite"><span id="alt"></span><button class="lune" id="menu" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></span></div>
<div class="annonce" id="annonce" aria-hidden="true"></div><div class="appel" id="appel" aria-hidden="true"></div>
<div class="route"><div class="rail"><span class="ici"></span><div class="mobile" id="route"></div><div class="cases">${[1, 2, 3, 4, 5, 6].map(n => `<i>${n}</i>`).join('')}</div></div></div>
<section class="bord"><div class="fondbord"></div><div class="pastille" id="pastille" role="status"></div>
  <div class="rang">${place('ailes-0', 'p', '<small>Ailes</small>')}
    <svg class="cadran" viewBox="0 0 220 84" role="img" aria-label="Inclinaison des ailes">
      <g class="grad">${[-3, -2, -1, 0, 1, 2, 3].map(k => { const a = k * 21 * Math.PI / 180, s = Math.sin(a), c = Math.cos(a); return `<line class="${Math.abs(k) === 3 ? 'rouge' : k ? '' : 'zero'}" x1="${110 + 96 * s}" y1="${102 - 96 * c}" x2="${110 + 84 * s}" y2="${102 - 84 * c}"/>`; }).join('')}</g>
      <g class="tourne" id="ailes"><path class="index" d="M110 19l5 8h-10z"/>
        <g class="silh" transform="translate(110 62)"><path d="M-62 -2.4 Q-61 -3.4 -59.6 -2.6 L-8 1.3 Q0 -.8 8 1.3 L59.6 -2.6 Q61 -3.4 62 -2.4 L61 -.9 L9 6.2 Q0 8.6 -9 6.2 L-61 -.9z"/><path d="M-.9 -26 Q0 -27.4 .9 -26 L2.4 -7 H-2.4z"/><path d="M-20 -10 Q-19 -11 -17.4 -10.6 L0 -9 L17.4 -10.6 Q19 -11 20 -10 L2 -6 H-2z"/><circle r="8.6"/><path fill-rule="evenodd" d="M-31.4 7.4a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM-28.4 7.4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM21.4 7.4a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM24.4 7.4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z"/></g></g>
    </svg>${place('ailes-1', 'c', '<small>Ailes</small>')}</div>
  <div class="rang gaz">${place('gaz-0', 'p', '<small>Gaz</small>')}
    <svg class="cadran" viewBox="0 0 220 60" role="img" aria-label="Total des gaz">
      <defs><clipPath id="rond"><rect x="0" y="20" width="220" height="24" rx="12"/></clipPath></defs>
      <g clip-path="url(#rond)"><rect class="z2" x="0" y="20" width="220" height="24"/><g class="glisse" id="zh"><rect class="z1" x="-240" y="20" width="240" height="24"/></g><g class="glisse" id="zb"><rect class="z0" x="-240" y="20" width="240" height="24"/></g></g>
      <g class="nums">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `<text x="${X(n)}" y="36.5">${n}</text>`).join('')}</g>
      <g class="glisse" id="aig"><path class="aig" d="M0 19 l-6.5 -11 h13z"/></g>
      <text class="leg glisse" id="l0" y="57">0 case</text><text class="leg glisse" id="l1" y="57">1 case</text><text class="leg glisse" id="l2" y="57">2 cases</text>
    </svg>${place('gaz-1', 'c', '<small>Gaz</small>')}</div>
  <div class="rang deux">
    <div class="bloc"><p>Train</p><div class="places">${place('train-0', 'p', '1·2') + place('train-1', 'p', '3·4') + place('train-2', 'p', '5·6')}</div></div>
    <div class="bloc"><p>Freins</p><div class="places">${place('freins-0', 'p', '2') + place('freins-1', 'p', '4') + place('freins-2', 'p', '6')}</div></div></div>
  <div class="rang deux quatre">
    <div class="bloc"><p>Volets</p><div class="places">${place('volets-0', 'c', '1·2') + place('volets-1', 'c', '2·3') + place('volets-2', 'c', '4·5') + place('volets-3', 'c', '5·6')}</div></div>
    <button class="bloc relance" id="relance"><p>Relance</p><span class="jetons"><i></i><i></i></span></button></div>
  <div class="rang deux">
    <div class="bloc"><p>Radio</p><div class="places">${place('radio-0', 'p', ONDE) + place('radio-1', 'c', ONDE) + place('radio-2', 'c', ONDE)}</div></div>
    <div class="bloc"><p>Café<span id="ncafe" class="tasses"><i></i><i></i><i></i></span></p><div class="places">${place('cafe-0', 'd', TASSE) + place('cafe-1', 'd', TASSE) + place('cafe-2', 'd', TASSE)}</div></div></div>
  <div class="pied"><div class="tri" id="tri" hidden><button class="non" id="trinon"></button><button class="oui" id="trioui"></button></div><div class="info"><span id="msg" aria-live="polite"></span><span class="autre"><span id="nomautre"></span>${'<i class="parti"></i>'.repeat(4)}</span></div>
    <div class="main" id="main">${'<div class="creux"></div>'.repeat(4)}<button class="bouton" id="lancer">Lancer les dés</button></div></div>
</section>
<div class="reglage" id="reglage" data-off><button data-a="-1" aria-label="Un café : moins un">−1</button><button data-a="1" aria-label="Un café : plus un">+1</button></div>
<div id="vol"></div><div id="ciel" aria-hidden="true"></div>`);
tel.insertAdjacentHTML('beforeend', `<section class="fin part" id="fin"><h1 id="titrefin"></h1><p id="textefin"></p><ul class="liste" id="liste"></ul>
  <div class="actions" id="suite"><button class="bouton" id="rejouer">Refaire un vol</button><div class="duo"><button class="bouton second" id="echanger">Échanger les rôles</button><button class="bouton second" id="finir">Quitter</button></div><div class="duo liens"><button class="texte" id="bilan">Manche par manche</button><button class="texte" id="aeros">Aéroports</button></div></div></section>`);

/* ---------- Dés ---------- */
const POINTS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const VERS = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const pose = (v, tx = 0, ty = 0) => `rotateX(${VERS[v][0] + tx * 360}deg) rotateY(${VERS[v][1] + ty * 360}deg)`;
function creeDe(v, j) {
  const d = document.createElement('div'); d.className = 'de ' + 'pc'[j]; d.v = v;
  d.innerHTML = `<div class="saut"><div class="cube">${[1, 2, 3, 4, 5, 6].map(f => `<div class="face f${f}">${POINTS[f].map(p => `<i class="g${p}"></i>`).join('')}</div>`).join('')}</div></div>`;
  const c = $('.cube', d); c.style.transform = pose(v); c.dataset.v = v; c.classList.add('plat'); return d;
}
function tourne(d, v, ms = 420, tx = 0, ty = 0, ease = DOUX) { // montre une autre face
  const c = $('.cube', d), de0 = c.style.transform; c.style.transform = pose(v); c.dataset.v = d.v = v; const n = c.n = (c.n || 0) + 1; c.classList.remove('plat'); // le volume ne sert que pendant le mouvement
  return c.animate([{ transform: tx || ty ? pose(v, tx, ty) : de0 }, { transform: pose(v) }], { duration: calme ? 1 : ms, easing: ease }).finished.then(() => { if (n === c.n) c.classList.add('plat'); });
}
function roule(d, i) {
  const ms = 950 + i * 90;
  $('.saut', d).animate([{ transform: 'translateY(90px) scale(.7)', opacity: 0 }, { transform: 'translateY(-46px) scale(1.12)', opacity: 1, offset: .38, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'none', offset: .72, easing: 'cubic-bezier(.1,.6,.5,1)' }, { transform: 'translateY(-9px)', offset: .85, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'none' }], { duration: calme ? 1 : ms, easing: 'cubic-bezier(.1,.7,.4,1)', delay: calme ? 0 : i * 70, fill: 'backwards' });
  return tourne(d, d.v, ms * .82 + i * 70, i % 2 ? 2 : -2, i % 2 ? -1 : 2, 'cubic-bezier(.15,.6,.35,1)');
}
async function vole(d, r0, cible) { // vol en cloche jusqu'à la place
  const rt = tel.getBoundingClientRect(), r = cible.getBoundingClientRect(), t = 38;
  const x = r.left - rt.left + (r.width - t) / 2, y = r.top - rt.top + (r.height - t) / 2;
  d.className = 'de vol ' + (d.classList.contains('c') ? 'c' : 'p'); d.style.cssText = `left:${x}px;top:${y}px`;
  $('#vol').append(d);
  const dx = r0.left - rt.left + r0.width / 2 - x - t / 2, dy = r0.top - rt.top + r0.height / 2 - y - t / 2, e = r0.width / t;
  const ms = calme ? 1 : 460 + Math.min(220, Math.hypot(dx, dy) * .4);
  const a = d.animate([{ transform: `translate(${dx}px,${dy}px) scale(${e})` }, { transform: `translate(${dx * .4}px,${dy * .4 - 34}px) scale(${Math.max(e, 1) * 1.18})`, offset: .5, easing: 'cubic-bezier(.5,0,.85,.6)' }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.25,.6,.5,1)' });
  tourne(d, d.v, ms, 1, 0, 'cubic-bezier(.3,.5,.4,1)');
  await a.finished;
  d.className = 'de ' + (d.classList.contains('c') ? 'c' : 'p'); d.style.cssText = ''; cible.append(d);
  $('.saut', d).animate([{ transform: 'scale(1.1,.88)' }, { transform: 'none' }], { duration: calme ? 1 : 260, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  anneau(cible, d.classList.contains('c') ? 1 : 0);
}

/* ---------- Affichage de l'état ----------
   W = le vol tel qu'il est MONTRÉ ici ; J.P = le vol réel, parfois en avance pendant une animation. */
let W = V.neuf(), s = M.debut(A), moi = 0, gen = 0, file = [], occupe = false, premier = false;
let actif = false, choix = null, tri = null, envoi = null, cibleAvant = '', ouvert = '';
const ecran = (n) => { tel.dataset.ecran = n; if (App.table.quandEcran) App.table.quandEcran(n); };
const AUTRE = () => (moi ? 'pilote' : 'copilote');
const el = id => $(`[data-p="${id}"]`), creux = [...document.querySelectorAll('.creux')], tr = (id, t) => { $(id).style.transform = t; };
let ditN = 0, ditT = '';
const dit = async t => { if (ditT === t) return; ditT = t; const m = $('#msg'), n = ++ditN; m.style.opacity = 0; await dors(150); if (n !== ditN) return; m.textContent = t; m.style.opacity = 1; };
let altVue = 0, altN = 0;
function altitude() { // le compteur défile jusqu'à la nouvelle hauteur
  const but = (7 - s.r) * 300, de0 = altVue, n = ++altN, t0 = performance.now(), ecrit = x => { altVue = x; $('#alt').textContent = s.r === 7 && x < 1 ? 'Atterrissage' : (Math.round(x / 10) * 10).toLocaleString('fr-FR') + ' m'; };
  if (calme || de0 === but || de0 < but) return ecrit(but);
  const pas = t => { if (n !== altN) return; const q = Math.min(1, (t - t0) / 1300); ecrit(de0 + (but - de0) * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas);
}
function annonce(t, x) { const a = $('#annonce'); a.innerHTML = `<b>${t}</b><span>${x}</span>`; if (!calme) a.animate([{ transform: 'translateX(-46px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .2 }, { transform: 'translateX(8px)', opacity: 1, offset: .75 }, { transform: 'translateX(60px)', opacity: 0 }], { duration: 1900, easing: 'cubic-bezier(.2,.7,.3,1)' }); }
function appel(n) { const a = $('#appel'); $('#annonce').getAnimations().forEach(x => x.cancel()); a.textContent = n; a.classList.toggle('mot', isNaN(n)); a.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .25 }, { transform: 'none', opacity: 1, offset: .6 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 720, easing: 'ease-out' }); }
function anneau(e, j, n = 1) { // onde autour d'une case
  if (calme) return; for (let i = 0; i < n; i++) { const o = document.createElement('span'); o.className = 'onde ' + 'pc'[j]; e.append(o); o.animate([{ transform: 'scale(.7)', opacity: .9 }, { transform: `scale(${n > 1 ? 2.1 : 1.6})`, opacity: 0 }], { duration: n > 1 ? 1100 : 560, delay: i * 200, easing: 'cubic-bezier(.1,.6,.4,1)', fill: 'both' }).finished.then(() => o.remove()); }
}
const salue = () => { if (!calme) creux.forEach((k, i) => { const d = $('.de', k); if (d) $('.saut', d).animate([{ transform: 'none' }, { transform: 'translateY(-9px)', offset: .4 }, { transform: 'none' }], { duration: 420, delay: i * 60, easing: 'ease-in-out' }); }); };
function jauges() {
  $('.cadran').classList.toggle('danger', Math.abs(s.tilt) >= 2);
  tr('#ailes', `rotate(${-s.tilt * 21}deg)`);
  const fin = s.r === A.manches, b = fin ? 2 * s.fr : M.bas(s), h = fin ? 12 : M.haut(s), xb = b < 2 ? 0 : X(b) + 10, xh = X(Math.min(h, 12)) + 10;
  tr('#zb', `translateX(${xb}px)`); tr('#zh', `translateX(${xh}px)`);
  const L = (id, g, d, t) => { const e = $(id); e.textContent = t; e.style.transform = `translateX(${(g + d) / 2}px)`; e.style.opacity = d - g > 34 ? 1 : 0; };
  L('#l0', 0, xb, fin ? 'freiné' : '0 case'); L('#l1', xb, xh, fin ? 'trop vite' : '1 case'); L('#l2', xh, 220, '2 cases');
  const g = s.gaz[0] && s.gaz[1] ? s.gaz[0] + s.gaz[1] : 0; $('#aig').style.opacity = g ? 1 : 0; if (g) tr('#aig', `translateX(${X(g)}px)`);
  [0, 1, 2].forEach(i => { el('train-' + i).classList.toggle('fait', !!s.train[i]); el('freins-' + i).classList.toggle('fait', i < s.fr); });
  [0, 1, 2, 3].forEach(i => el('volets-' + i).classList.toggle('fait', i < s.vol));
  $('#ncafe').setAttribute('aria-label', s.cafe + ' en réserve'); $('#ncafe').querySelectorAll('i').forEach((e, i) => e.classList.toggle('plein', i < s.cafe)); $('#manche').textContent = 'Manche ' + s.r + ' sur 7';
  altitude();
  document.querySelectorAll('.jetons i').forEach((e, i) => e.classList.toggle('plein', i < s.rel)); boutonRelance();
  Scene.etat(s);
}
function clignote(id) { const e = el(id); if (!calme && e) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: .35 }, { transform: 'scale(1)' }], { duration: 460, easing: DOUX }); }
function route() { // avions posés sur la bande du haut ; elle glisse quand on avance
  const n = {}; $('#route').innerHTML = '<span class="but"></span>' + s.av.map(d => { const k = A.dist - d, i = n[d] = (n[d] || 0) + 1; return `<svg class="av" data-d="${d}" viewBox="0 0 24 24" data-g="calc(${k / 6 * 100}% + ${8 + (i - 1) * 20}px)">${AVION}</svg>`; }).join('');
  const b = $('#route .but'); b.style.left = A.dist / 6 * 100 + '%'; b.style.width = 100 / 6 + '%'; document.querySelectorAll('#route .av').forEach(e => { e.style.left = e.dataset.g; });
  tr('#route', `translateX(${-(A.dist - s.dist) / 6 * 100}%)`);
}
const dots = () => { const n = W.phase === 'jeu' ? s.main[1 - moi].length : 0; document.querySelectorAll('.autre i').forEach((e, i) => e.classList.toggle('parti', i >= n)); };
const boutonRelance = () => { $('#relance').disabled = !(W.phase === 'jeu' && !tri && !envoi && (W.droit[moi] || (s.rel && s.main[moi].length && !W.droit[1 - moi]))); };
function pastille() { // ennui de liaison, visible sans gêner le jeu
  const t = !J.P || J.solo ? '' : !J.enLigne ? 'Connexion coupée, on réessaie' : J.deux && !J.autreLa ? `Le ${AUTRE()} n'est plus à l'écran` : '';
  const p = $('#pastille'); if (t) p.textContent = t; p.classList.toggle('vu', !!t);
}
const dispo = () => { // coups permis pour le dé choisi
  if (!choix) return []; const des = J.main().slice(), i = choix.i;
  return V.coups(s, moi, des).filter(c => des[c.i] === choix.v && c.a === choix.a).map(c => ({ ...c, i }));
};
const cible = (j, c) => V.place(s, j, c);
function allume() {
  document.querySelectorAll('.place.ok,.place.vise').forEach(e => e.classList.remove('ok', 'vise'));
  document.querySelectorAll('.av.vise').forEach(e => e.classList.remove('vise'));
  for (const c of dispo()) { el(cible(moi, c)).classList.add('ok'); if (c.k === 'radio') { const a = $(`.av[data-d="${s.dist - c.v + 1}"]`); if (a) a.classList.add('vise'); } }
  const g = $('#reglage');
  if (choix && s.cafe) {
    const r = choix.d.parentNode.getBoundingClientRect(), t = tel.getBoundingClientRect(), v = choix.v;
    g.style.left = Math.max(12, Math.min(t.width - 110, r.left - t.left + r.width / 2 - 49)) + 'px'; g.style.top = r.top - t.top - 62 + 'px';
    for (const b of g.children) { const a = choix.a + +b.dataset.a; b.disabled = Math.abs(a) > s.cafe || v + a < 1 || v + a > 6; }
    g.removeAttribute('data-off');
  } else g.setAttribute('data-off', '');
}
function choisis(d) {
  if (choix) { choix.d.classList.remove('choisi'); if (choix.a) tourne(choix.d, choix.v); }
  choix = d && (!choix || choix.d !== d) ? { d, i: d.i, a: 0, v: J.main()[d.i] } : null;
  if (choix) d.classList.add('choisi'); allume();
}

/* ---------- Gestes : toucher ou glisser ---------- */
$('#main').addEventListener('pointerdown', e => {
  const d = e.target.closest('.de'); if (!d) return; if (tri) return coche(d); if (!actif) return;
  const x0 = e.clientX, y0 = e.clientY, deja = choix && choix.d === d; let tire = false, vise = null;
  if (!deja) choisis(d); d.setPointerCapture(e.pointerId);
  const bouge = m => {
    const dx = m.clientX - x0, dy = m.clientY - y0; if (!tire && Math.hypot(dx, dy) < 8) return;
    if (!tire) { tire = true; d.classList.add('tire'); $('#reglage').setAttribute('data-off', ''); }
    d.style.transform = `translate(${dx}px,${dy - 26}px) scale(1.12)`;
    let best = null, bd = 62;
    for (const p of document.querySelectorAll('.place.ok')) { const r = p.getBoundingClientRect(), q = Math.hypot(r.left + r.width / 2 - m.clientX, r.top + r.height / 2 - (m.clientY - 26)); if (q < bd) { bd = q; best = p; } }
    if (best !== vise) { if (vise) vise.classList.remove('vise'); if (best) best.classList.add('vise'); vise = best; }
  };
  const lache = m => {
    d.removeEventListener('pointermove', bouge); d.removeEventListener('pointerup', lache); d.removeEventListener('pointercancel', lache);
    if (tire && vise && m.type === 'pointerup') return valide(vise.dataset.p);
    if (tire) { d.classList.remove('tire'); d.style.transform = ''; allume(); } else if (deja) choisis(null);
  };
  d.addEventListener('pointermove', bouge); d.addEventListener('pointerup', lache); d.addEventListener('pointercancel', lache);
});
$('.bord').addEventListener('click', e => { const p = e.target.closest('.place.ok'); if (p && choix && actif) valide(p.dataset.p); });
$('#reglage').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !choix || !actif) return; choix.a += +b.dataset.a; tourne(choix.d, choix.v + choix.a); allume(); });

async function valide(id) { // le dé part quand les deux téléphones sont d'accord
  const c = dispo().find(k => cible(moi, k) === id); if (!c || !actif) return;
  App.conseils.cache();
  actif = false; const d = choix.d, g = gen; choix = null; allume(); envoi = { d }; boutonRelance();
  const ok = await J.propose({ k: 'pose', c: c.k === 'train' ? [c.k, c.v, c.a, c.x] : [c.k, c.v, c.a] });
  if (g !== gen || ok) return;
  envoi = null; d.classList.remove('choisi', 'tire'); d.style.transform = ''; tourne(d, J.main()[d.i] || d.v); if (!occupe) repos();
}
const mesDes = () => creux.map(k => $('.de', k)).filter(Boolean);
function rattache() { // refait le lien entre les dés affichés et mes vrais dés
  const reste = J.main().map((v, i) => ({ v, i }));
  mesDes().forEach(d => { const n = reste.findIndex(r => r.v === d.v); if (n < 0) return; d.i = reste[n].i; reste.splice(n, 1); });
}

/* ---------- Relance : chacun choisit les dés à relancer ---------- */
function ouvreTri() { choisis(null); actif = false; tri = new Set(); $('#tri').hidden = false; $('#trinon').textContent = W.droit[moi] ? 'Garder mes dés' : 'Annuler'; titreTri(); boutonRelance(); dit('Quels dés relancer ?'); }
function fermeTri() { tri = null; $('#tri').hidden = true; mesDes().forEach(d => d.classList.remove('choisi')); }
function titreTri() { const n = tri.size, b = $('#trioui'); b.disabled = !n; b.textContent = n > 1 ? `Relancer ${n} dés` : n ? 'Relancer 1 dé' : 'Relancer'; }
function coche(d) { if (tri.has(d)) tri.delete(d); else tri.add(d); d.classList.toggle('choisi', tri.has(d)); titreTri(); }
$('#relance').addEventListener('click', () => { if (!tri && !occupe && !envoi) ouvreTri(); });
async function finTri(L) {
  const g = gen; fermeTri(); envoi = {}; boutonRelance();
  const ok = await J.relance(L.map(d => d.i)); if (g !== gen) return; envoi = null;
  if (ok && L.length) { L.forEach((d, n) => { d.v = J.main()[d.i]; roule(d, n); }); son('des'); actif = false; await dors(1100); if (g !== gen) return; }
  if (!occupe) repos();
}
$('#trioui').addEventListener('click', () => { if (tri && tri.size) finTri([...tri]); });
$('#trinon').addEventListener('click', () => { if (!tri) return; if (W.droit[moi]) finTri([]); else { fermeTri(); repos(); } });
$('#lancer').addEventListener('click', async () => {
  const b = $('#lancer'), g = gen; if (b.disabled) return; b.disabled = true;
  const ok = await J.propose({ k: 'lance' }); if (g !== gen) return; b.disabled = false; if (!ok && !occupe) repos();
});

/* ---------- Déroulé ---------- */
async function effets(c, av, j) {
  if (c.k === 'radio') anneau(el(cibleAvant), j, 3); else if (c.k !== 'ailes' && c.k !== 'gaz') { clignote(cibleAvant); Scene.secousse(c.k === 'cafe' ? 0 : .35); }
  const deux = c.k === 'ailes' ? s.ailes[0] && s.ailes[1] : s.gaz[0] && s.gaz[1];
  if (c.k !== 'ailes' && c.k !== 'gaz') son(c.k);
  if (c.k === 'ailes' && deux) { const e = Math.abs(s.ailes[0] - s.ailes[1]); jauges(); if (Math.abs(s.tilt) >= 2) { son('alarme'); Scene.secousse(.9); } dit(e ? `Écart de ${e} : on penche` : 'Parfait, ailes stables'); await dors(900); }
  else if (c.k === 'gaz' && deux) {
    jauges(); const n = av.dist - s.dist, t = s.gaz[0] + s.gaz[1];
    dit(s.r === 7 ? `Total ${t} : ` + (s.perdu ? 'trop vite' : 'bien freiné') : `Total ${t} : ` + (n > 0 ? `+${n} case${n > 1 ? 's' : ''}` : 'sur place')); await dors(450);
    if (n > 0) { tr('#route', `translateX(${-(A.dist - Math.max(0, s.dist)) / 6 * 100}%)`); son('avance'); passe('nuee', 4, 1300); await Scene.avance(n, s); }
  } else if (c.k === 'radio') {
    const d = av.dist - c.v + 1, touche = av.av.includes(d);
    if (touche) { const L = document.querySelectorAll(`.av[data-d="${d}"]`), a = L[L.length - 1]; dit("Route dégagée d'un avion"); Scene.degage(d); if (a) { a.removeAttribute('data-d'); a.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(10px,-34px) rotate(50deg) scale(.6)', opacity: 0 }], { duration: calme ? 1 : 650, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished.then(() => a.remove()); } await dors(500); }
    else dit('Aucun avion à cet endroit');
  } else if (c.k !== 'ailes' && c.k !== 'gaz') { jauges(); dit({ train: 'Train sorti', volets: 'Volets sortis', freins: 'Freins serrés', cafe: 'Un café en réserve' }[c.k]); await dors(350); }
  jauges();
}
/* Passages devant la fenêtre : nuages quand on avance, filets d'air pendant une rafale. */
function passe(classe, n, ms, sens = -1) {
  if (calme) return;
  for (let i = 0; i < n; i++) {
    const o = document.createElement('span'); o.className = classe; o.style.top = 12 + Math.random() * 26 + '%'; $('#ciel').append(o);
    const L = tel.clientWidth, a = sens < 0 ? L + 40 : -240, b = sens < 0 ? -240 : L + 40;
    o.animate([{ transform: `translateX(${a}px)`, opacity: 0 }, { opacity: .85, offset: .25 }, { opacity: .85, offset: .7 }, { transform: `translateX(${b}px)`, opacity: 0 }], { duration: ms * (.8 + Math.random() * .4), delay: i * 130, easing: 'linear', fill: 'both' }).finished.then(() => o.remove(), () => o.remove());
  }
}
function debutManche() {
  jauges(); dots(); son('manche'); $('.route').classList.toggle('finale', s.r === A.manches);
  if (s.rafale) { son('avance'); passe('filet', 7, 800, s.rafale > 0 ? -1 : 1); Scene.secousse(.7); }
  annonce('Manche ' + s.r, s.rafale ? `Rafale côté ${s.rafale > 0 ? 'pilote' : 'copilote'}` : s.r === 7 ? 'On se pose' : ((7 - s.r) * 300).toLocaleString('fr-FR') + ' m');
}
function sortDes(anime) { // mes dés de la manche
  mesDes().forEach(d => d.remove());
  J.main().forEach((v, i) => { const d = creeDe(v, moi); d.i = i; creux[i].append(d); if (anime) roule(d, i); });
}
async function montre({ qui, e }) { // un évènement, avec son animation
  const g = gen, j = V.siege(W, qui), av = { dist: s.dist, av: s.av.slice() }, la = () => g === gen;
  if (e.k === 'pose') {
    const [k, v, a, x] = e.c, c = { k, v, a, x }, avant = s.main[j].length; cibleAvant = cible(j, c); const but = el(cibleAvant);
    if (!V.applique(W, qui, e)) return;
    tel.classList.remove('pense'); let d, r;
    if (j === moi) {
      d = envoi && envoi.d || mesDes().find(q => q.v === v - a) || creeDe(v, j); envoi = null; r = (d.isConnected ? d : $('#main')).getBoundingClientRect();
      d.classList.remove('choisi', 'tire'); d.style.transform = '';
    } else { d = creeDe(v, j); r = document.querySelectorAll('.autre i')[avant - 1].getBoundingClientRect(); }
    d.v = v; if (W.phase === 'jeu') dots(); else document.querySelectorAll('.autre i').forEach(i => i.classList.add('parti'));
    await vole(d, r, but); if (!la()) return; son(j === moi ? 'pose' : 'autre'); if (j === moi) rattache();
    await effets(c, av, j); if (!la()) return;
    if (W.phase !== 'bilan') return;
    V.suite(W); await dors(500); if (!la()) return;
    if (W.phase === 'fini') return termine();
    const L = [...document.querySelectorAll('.place .de')];
    await Promise.all(L.map((q, i) => q.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(14px) scale(.6)', opacity: 0 }], { duration: calme ? 1 : 240, delay: calme ? 0 : i * 28, easing: 'ease-in', fill: 'forwards' }).finished)); if (!la()) return;
    L.forEach(q => q.remove()); Scene.descend(s); debutManche(); return;
  }
  if (!V.applique(W, qui, e)) return;
  if (e.k === 'depart') { nettoie(); s = W.s; moi = V.siege(W, J.moi); habille(); altVue = 0; route(); Scene.debut(s); ecran('partie'); debutManche(); }
  else if (e.k === 'lance') { if (W.phase === 'jeu') { $('#lancer').hidden = true; dit('Silence'); sortDes(true); son('des'); document.querySelectorAll('.autre i').forEach((q, i) => setTimeout(() => la() && q.classList.remove('parti'), 90 * i)); await dors(1250); } }
  else if (e.k === 'relance') { jauges(); if (j !== moi) { dit(`Le ${AUTRE()} relance`); await dors(900); } }
  else if (e.k === 'refait' && j !== moi) { document.querySelectorAll('.autre i:not(.parti)').forEach(q => clignoteE(q)); await dors(500); }
}
const clignoteE = (e) => { if (!calme) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 500 }); };
function habille() { tel.dataset.moi = moi; $('#nomautre').textContent = moi ? 'Pilote' : 'Copilote'; }
function nettoie() { // table vide
  App.conseils.cache(); $('.route').classList.remove('finale');
  envoi = null; choix = null; actif = false; if (tri) fermeTri(); tel.classList.remove('pense'); document.querySelectorAll('.bord .de, #vol .de').forEach(d => d.remove());
  document.querySelectorAll('.place.ok,.place.vise').forEach(e => e.classList.remove('ok', 'vise')); $('#reglage').setAttribute('data-off', ''); $('#fin').classList.add('part'); $('#lancer').hidden = true;
}
async function rattrape(L) { // beaucoup de retard (retour dans l'appli) : on remet la table d'un coup
  for (const { qui, e } of L) if (V.applique(W, qui, e)) V.suite(W);
  if (!W.s || W.phase === 'salon' || W.phase === 'quitte') return;
  nettoie(); s = W.s; moi = V.siege(W, J.moi); habille(); altVue = 0; route(); Scene.debut(s);
  $('.route').classList.toggle('finale', s.r === A.manches); W.poses.forEach(p => el(p.id).append(creeDe(p.v, p.j))); jauges(); if (W.phase === 'fini') return termine();
  ecran('partie'); sortDes(false); dots();
}
function repos() { // plus rien à montrer : que peut-on faire maintenant ?
  if (!J.P) return; if (ouvert !== W.phase) { ouvert = W.phase; } if (App.table.quandPhase) App.table.quandPhase(W);
  if (W.phase === 'quitte' && tel.dataset.ecran !== 'accueil') return parti();
  if (W.phase === 'des') { $('#lancer').hidden = !!W.pret[moi]; $('#lancer').disabled = false; dit(W.pret[moi] ? `Le ${AUTRE()} n'a pas encore lancé` : W.pret[1 - moi] ? `Le ${AUTRE()} est prêt` : s.r === 7 ? 'Dernière manche' : 'Parlez-vous, puis silence'); boutonRelance(); }
  else if (W.phase === 'jeu') {
    const t = V.aQui(W), avant = actif; actif = false;
    if (W.droit[moi]) { if (!tri && !envoi) ouvreTri(); }
    else if (W.droit[1 - moi]) { tel.classList.add('pense'); dit(`Le ${AUTRE()} choisit ses dés`); }
    else if (t === moi) { tel.classList.remove('pense'); actif = !tri && !envoi; if (!tri) { dit('À vous'); if (!avant) salue(); } }
    else { tel.classList.add('pense'); if (!tri) dit(`Le ${AUTRE()} réfléchit`); }
    boutonRelance();
  }
  if (W.phase === 'des' || W.phase === 'jeu') App.conseils.voit(s, W.phase, actif); else App.conseils.cache();
  if (J.solo) J.joueRobot(900);
}
async function pompe() {
  if (occupe) return; occupe = true; const g = gen; await null; // laisse arriver tout le paquet
  while (g === gen && file.length) {
    const tout = file.length > 3 || (premier && file.length > 1); premier = false;
    if (tout) await rattrape(file.splice(0)); else { actif = false; if (file[0].e.k !== 'pose') App.conseils.cache(); await montre(file.shift()); }
  }
  if (g === gen) { occupe = false; repos(); }
}

/* ---------- Fin du vol ---------- */
const RATES = { 'décrochage': ['Décrochage', "Les ailes ont trop penché. Rapprochez vos deux dés, ou compensez plus tôt."], collision: ['Collision', "Un avion était encore sur votre case. La radio avec un 1 l'aurait écarté."], 'piste dépassée': ['Piste dépassée', 'Une fois au-dessus de la piste, gardez les gaz bas.'], 'trop vite': ['Trop vite', "Le total des gaz a dépassé vos freins."], 'pas arrivés': ['Trop court', "La piste était encore trop loin. Avancez davantage avant de sortir les volets."] };
const MANQUE = { 'ailes penchées': ['Ailes penchées', "Au moment de toucher, l'avion doit être à plat."], train: ['Pas de train', 'Les trois trains doivent être sortis avant la piste.'], volets: ['Trop peu de volets', 'Les quatre volets doivent être sortis avant la piste.'], 'avions restants': ['Piste occupée', "Il restait un avion sur la route. La radio aurait pu l'écarter."] };
async function termine() {
  const gagne = !s.perdu; dit(''); choix = null; allume(); ecran('fin'); $('#fin').classList.add('part');
  $('#liste').innerHTML = gagne ? ['Ailes à plat', 'Train sorti', 'Volets sortis', 'Route libre', 'Vitesse tenue'].map(x => `<li><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${x}</li>`).join('') : '';
  const g = gen; $('#bilan').hidden = !W.journal.length; $('#aeros').hidden = false; App.conseils.cache();
  if (W.journal.length) App.carnet.note(J.solo ? 'solo' + Date.now() : J.code + '/' + W.vol, W.ap, s.perdu);
  if (!gagne) son('rate');
  await (gagne ? Scene.atterrit(appel, () => { son('roues'); appel('Touché'); }) : Scene.rate(s.perdu)); if (g !== gen || tel.dataset.ecran !== 'fin') return;
  const [t, x] = gagne ? ['Posés.', `${V.aero(W).nom}, vol ${W.vol}. Belle équipe.`] : RATES[s.perdu] || MANQUE[s.perdu] || ['Raté', "Il manquait encore quelque chose pour se poser. Tout doit être sorti et les ailes à plat."];
  if (gagne) son('gagne'); $('#titrefin').textContent = t; $('#textefin').textContent = x; $('#fin').classList.remove('part');
  if (!calme) $('#liste').querySelectorAll('li').forEach((e, i) => { e.animate([{ transform: 'translateY(14px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 350 + i * 190, easing: 'cubic-bezier(.3,1.45,.5,1)', fill: 'backwards' }); $('path', e).animate([{ strokeDashoffset: 24 }, { strokeDashoffset: 0 }], { duration: 300, delay: 560 + i * 190, fill: 'backwards' }); });
}
/* Le vol raconté, manche par manche (ouvert depuis l'écran de fin). */
const S = (n) => (n > 1 ? 's' : '');
function bilan() {
  let av = { dist: A.dist, train: 0, vol: 0, fr: 0, av: V.aero(W).avions.length };
  const lignes = W.journal.map((e) => {
    const L = [], pas = av.dist - e.dist, degage = av.av - e.av;
    if (e.rafale) L.push(`rafale côté ${e.rafale > 0 ? 'pilote' : 'copilote'}`);
    if (e.r === A.manches) { if (e.gaz) L.push(`Gaz ${e.gaz}, freins ${e.fr ? A.freins[e.fr - 1] : 0}`); }
    else if (pas > 0) L.push(`avance de ${pas} case${S(pas)}`); else if (e.gaz) L.push('sur place');
    L.push(e.tilt ? `ailes penchées de ${Math.abs(e.tilt)} côté ${e.tilt > 0 ? 'pilote' : 'copilote'}` : 'ailes à plat');
    if (e.train > av.train) L.push(`train ${e.train}/3`);
    if (e.vol > av.vol) L.push(`volets ${e.vol}/4`);
    if (e.fr > av.fr) L.push(`freins à ${A.freins[e.fr - 1]}`);
    if (degage > 0) L.push(`${degage} avion${S(degage)} écarté${S(degage)}`);
    av = e; const rate = e.perdu && (RATES[e.perdu] || MANQUE[e.perdu]), t = L.join(', ');
    return `<li${rate ? ' class="rate"' : ''}><b>Manche ${e.r}</b><span>${t[0].toUpperCase() + t.slice(1)}.${rate ? ` <strong>${rate[0]}.</strong>` : ''}</span></li>`;
  });
  const reste = [av.dist > 0 ? `piste à ${av.dist} case${S(av.dist)}` : 'sur la piste', `train ${av.train}/3`, `volets ${av.vol}/4`, av.fr ? `freins à ${A.freins[av.fr - 1]}` : 'aucun frein', av.av ? `${av.av} avion${S(av.av)} en route` : 'route libre'].join(', ');
  return `<ol class="carnet">${lignes.join('')}</ol><h3>À la fin</h3><p>${reste[0].toUpperCase() + reste.slice(1)}.</p>`;
}
function parti() { // l'autre a quitté la partie
  nettoie(); dit(''); ecran('fin'); $('#liste').innerHTML = ''; $('#titrefin').textContent = 'Fin du vol'; $('#textefin').textContent = `Le ${AUTRE()} a quitté la partie.`; $('#rejouer').hidden = $('#echanger').hidden = $('#bilan').hidden = $('#aeros').hidden = true; $('#fin').classList.remove('part');
}
const redecolle = async (p) => { const b = [$('#rejouer'), $('#echanger')], g = gen; b.forEach(x => { x.disabled = true; }); await J.propose({ k: 'depart', p }); if (g === gen) b.forEach(x => { x.disabled = false; }); };
$('#rejouer').addEventListener('click', () => redecolle(J.P.pil));
$('#echanger').addEventListener('click', () => redecolle(J.P.pil === 'a' ? 'b' : 'a'));

App.table = {
  bilan, creeDe, roule, pastille, calme, DOUX, quandEcran: null, quandPhase: null, vue: () => W,
  /* Nouvelle partie à suivre. reprise = la première livraison d'évènements est remise d'un coup, sans animation. */
  ouvre(reprise) { gen++; file = []; occupe = false; premier = !!reprise; W = V.neuf(); nettoie(); $('#rejouer').hidden = $('#echanger').hidden = $('#aeros').hidden = false; [$('#rejouer'), $('#echanger')].forEach(x => { x.disabled = false; }); pastille(); },
  recoit(c) { file.push(c); pompe(); },
  repose: () => { if (!occupe) repos(); },
  accueil() { this.ouvre(false); s = M.debut(A); M.manche(A, s); moi = 0; habille(); route(); jauges(); $('#relance').disabled = true; Scene.debut(s); ecran('accueil'); }
};
})();
