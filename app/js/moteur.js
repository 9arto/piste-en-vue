/* Piste en vue — RÈGLES DU JEU (v3, conformes au livret officiel ; voir docs/REGLES.md).
   Mêmes fonctions que tools/simulation.js : tests/vol_test.js vérifie qu'elles restent identiques. */
window.App = window.App || {};
(() => {
'use strict';
// avions = distance à la piste de chaque avion (dist = case de départ, 0 = piste). relances = manches où l'on en gagne une.
const BASE = { manches: 7, dist: 5, avions: [3, 2, 1, 1, 0], cafes: 0, relances: [1, 5], train: [[1, 2], [3, 4], [5, 6]], volets: [[1, 2], [2, 3], [4, 5], [5, 6]], freins: [2, 4, 6] };
// Les aéroports : même piste, approches de plus en plus chargées. vent = rafales annoncées {manche: crans}.
const AEROPORTS = [
  { ...BASE, nom: 'Val-Mimosa', texte: 'Ciel calme, 5 avions sur la route.' },
  { ...BASE, nom: 'Port-Embruns', avions: [3, 2, 2, 1, 1, 0], vent: { 3: 1, 5: -1 }, texte: '6 avions, et des rafales aux manches 3 et 5.' },
  { ...BASE, nom: 'Haute-Roche', avions: [4, 3, 2, 2, 1, 1, 0], relances: [1], vent: { 2: -1, 4: 1, 6: -1 }, texte: '7 avions, rafales aux manches 2, 4 et 6, une seule relance.' }
];
const de = () => 1 + Math.floor(Math.random() * 6);
const bruit = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2;
const bas = s => 4 + s.train[0] + s.train[1] + s.train[2], haut = s => 8 + s.vol;
const avance = (s, t) => t <= bas(s) ? 0 : t <= haut(s) ? 1 : 2;
const debut = A => ({ r: 1, dist: A.dist, av: A.avions.slice(), tilt: 0, train: [0, 0, 0], vol: 0, fr: 0, cafe: A.cafes, rel: 0, perdu: '' });
function manche(A, s, tire = de) {
  s.main = [0, 1].map(() => [0, 0, 0, 0].map(() => tire()));
  s.ailes = [0, 0]; s.gaz = [0, 0]; s.radio = [0, 0]; s.conc = 0; s.pris = [0, 0, 0]; s.tour = (s.r - 1) % 2;
  if (A.vent) { const t = s.tilt; if (A.vent[s.r]) s.tilt = Math.max(-2, Math.min(2, t + A.vent[s.r])); s.rafale = s.tilt - t; } // le vent ne fait jamais décrocher à lui seul
  if (A.relances.includes(s.r)) s.rel++;
}
const copie = s => ({ ...s, av: s.av.slice(), train: s.train.slice(), main: [s.main[0].slice(), s.main[1].slice()], ailes: s.ailes.slice(), gaz: s.gaz.slice(), radio: s.radio.slice(), pris: s.pris.slice() });
const oblig = (s, j) => (s.ailes[j] ? 0 : 1) + (s.gaz[j] ? 0 : 1);
function actions(A, s, j) {
  const m = s.main[j], libre = m.length > oblig(s, j), out = [], vus = {};
  for (let i = 0; i < m.length; i++) {
    if (vus[m[i]]) continue; vus[m[i]] = 1;
    const M = Math.min(3, s.cafe);
    for (let a = -M; a <= M; a++) {
      const v = m[i] + a; if (v < 1 || v > 6) continue;
      const p = (k, x) => out.push({ i, a, v, k, x });
      if (!s.ailes[j]) p('ailes');
      if (!s.gaz[j]) p('gaz');
      if (!libre) continue;
      if (s.radio[j] < 1 + j && (!a || s.av.includes(s.dist - v + 1))) p('radio'); // sans avion visé : dé posé pour rien
      if (j === 0) {
        for (let w = 0; w < 3; w++) if (!s.pris[w] && (!a || !s.train[w]) && A.train[w].includes(v)) p('train', w);
        if (s.fr < 3 && A.freins[s.fr] === v) p('freins');
      } else if (s.vol < 4 && A.volets[s.vol].includes(v)) p('volets');
      if (!a && s.conc < 3) p('cafe');
    }
  }
  return out;
}
function joue(A, s, j, c) {
  s.main[j].splice(c.i, 1); s.cafe -= Math.abs(c.a);
  const v = c.v, o = 1 - j;
  if (c.k === 'ailes') { s.ailes[j] = v; if (s.ailes[o]) { s.tilt += s.ailes[0] - s.ailes[1]; if (Math.abs(s.tilt) >= 3) s.perdu = 'décrochage'; } }
  else if (c.k === 'gaz') {
    s.gaz[j] = v;
    if (s.gaz[o]) {
      const t = s.gaz[0] + s.gaz[1];
      if (s.r === A.manches) { if (t > 2 * s.fr) s.perdu = 'trop vite'; } // comparé aux freins déjà serrés, tout de suite
      else for (let n = avance(s, t); n > 0; n--) {
        if (s.av.includes(s.dist)) { s.perdu = 'collision'; break; }
        if (--s.dist < 0) { s.perdu = 'piste dépassée'; break; }
      }
    }
  } else if (c.k === 'radio') { s.radio[j]++; const q = s.av.indexOf(s.dist - v + 1); if (q >= 0) s.av.splice(q, 1); }
  else if (c.k === 'train') { s.train[c.x] = 1; s.pris[c.x] = 1; }
  else if (c.k === 'volets') s.vol++;
  else if (c.k === 'freins') s.fr++;
  else if (c.k === 'cafe') { s.conc++; s.cafe = Math.min(3, s.cafe + 1); }
}
function finManche(A, s) {
  if (s.perdu) return true;
  if (s.r === A.manches) {
    s.perdu = s.dist ? 'pas arrivés' : s.tilt ? 'ailes penchées' : s.train.includes(0) ? 'train' : s.vol < 4 ? 'volets' : s.av.length ? 'avions restants' : '';
    return true;
  }
  if (s.dist > 2 * (A.manches - 1 - s.r)) { s.perdu = 'pas arrivés'; return true; }
  s.r++; return false;
}
// Joueur « bon sens » : note chaque coup avec ce qu'il voit (ses dés + le tableau).
function note(A, s, j, c) {
  const o = 1 - j, v = c.v, fin = s.r === A.manches;
  const n = -Math.abs(c.a) * (fin ? 0.3 : 2);
  if (c.k === 'ailes') {
    if (s.ailes[o]) {
      const t = Math.abs(s.tilt + (j ? s.ailes[0] - v : v - s.ailes[1]));
      return t >= 3 ? -1000 : fin && t ? -500 : n + 12 - 5 * t;
    }
    return n + 3 - 1.5 * Math.abs(v - (3.5 + (j ? 1 : -1) * s.tilt / 2));
  }
  if (c.k === 'gaz') {
    if (fin) return s.gaz[o] ? (s.gaz[o] + v <= 2 * s.fr ? n + 8 : -500) : n + 5 - 2 * (v - 1);
    const R = A.manches - 1 - s.r, vise = s.dist * R / (R + 1), l = bas(s), h = haut(s);
    const val = a => { for (let k = 0; k < a; k++) if (s.dist - k <= 0 || s.av.includes(s.dist - k)) return -1000; const d = s.dist - a; return d > 2 * R ? -900 : 8 - 4 * Math.abs(d - vise); };
    if (s.gaz[o]) return n + val(avance(s, s.gaz[o] + v));
    let b = 0, bv = -1e9; for (let a = 0; a <= 2; a++) { const x = val(a); if (x > bv) { bv = x; b = a; } }
    return n + 3 - (s.av.includes(s.dist) || s.av.includes(s.dist - 1) ? 4 : 0) - 1.5 * Math.abs(v - [l / 2 - 0.5, (l + h + 1) / 4, Math.min(6, h / 2 + 0.8)][b]);
  }
  const presse = fin ? 6 : 0;
  if (c.k === 'radio' && !s.av.includes(s.dist - v + 1)) return 0;
  if (c.k === 'train' && s.train[c.x]) return 0.5;
  if (c.k === 'radio') return n + presse + (v === 1 ? 12 : v === 2 ? 10 : 6);
  if (c.k === 'train') return n + presse + 8;
  if (c.k === 'volets') return n + presse + 9;
  if (c.k === 'freins') return n + presse + 8.5;
  return c.k === 'cafe' ? (s.cafe < 3 ? 2 : 0.2) : 0;
}
function choisit(A, s, j, niv, K) {
  const liste = () => actions(A, s, j).map(c => ({ c, n: note(A, s, j, c) + (niv === 'debutant' ? 4 * bruit() : 0) })).sort((a, b) => b.n - a.n);
  let L = liste();
  // Relance : gardée pour les coups durs (un dé obligatoire ne convient pas).
  const mal = k => { if (s[k][j] || k === 'gaz' && s.r === A.manches && s.main[j].length > oblig(s, j)) return false; const l = L.filter(x => x.c.k === k); return l.length > 0 && l[0].n < -100; };
  if (s.rel && (mal('ailes') || mal('gaz'))) { s.rel--; s.main[j] = s.main[j].map(de); L = liste(); }
  if (niv !== 'expert' || L.length === 1) return L[0].c;
  // Expert : imagine les dés cachés de l'autre, finit la partie de tête ; K essais par coup, 5 x K de plus pour les 3 meilleurs.
  const vus = {}, T = [];
  for (const x of L) { const k = x.c.k + x.c.v + (x.c.x ?? '') + x.c.a; if (!vus[k]) { vus[k] = 1; T.push(x); } if (T.length >= 7) break; }
  const essaie = (x, n) => {
    for (let k = 0; k < n; k++) {
      const t = copie(s), o = 1 - j; t.main[o] = s.main[o].map(de);
      joue(A, t, j, x.c); t.tour = o; x.g += partie(A, t, ['habitue', 'habitue']).perdu ? 0 : 1;
    }
    x.t += n;
  };
  const tri = (a, b) => b.g / b.t - a.g / a.t;
  for (const x of T) { x.g = 0; x.t = 0; essaie(x, K); }
  T.sort(tri); const F = T.slice(0, 3); for (const x of F) essaie(x, 5 * K);
  return F.sort(tri)[0].c;
}
function partie(A, s, niv, K, stat) {
  if (!s) { s = debut(A); manche(A, s); }
  for (;;) {
    while (!s.perdu && (s.main[0].length || s.main[1].length)) {
      const j = s.main[s.tour].length ? s.tour : 1 - s.tour, c = choisit(A, s, j, niv[j], K);
      if (stat) stat[c.k] = (stat[c.k] || 0) + 1;
      joue(A, s, j, c); s.tour = 1 - j;
    }
    if (finManche(A, s)) return s;
    manche(A, s);
  }
}
App.moteur = { AEROPORTS, BASE, debut, manche, actions, joue, finManche, choisit, bas, haut };
})();
